"use server";

import type { ApplicationRequest, AttachmentType, AttachmentUpload } from "@/lib/career/career-api";
import { ATTACHMENT_TYPE_LABELS, LIMITS } from "@/lib/career/career-api";
import { CareerApiError, getJob, isValidSlug, submitApplication } from "@/lib/career/client";

import { isJobClosed, SUBMIT_UNCERTAIN_MESSAGE, todayInJakarta, type ApplyState } from "./shared";
import { isKnownErrorKey, normalizePayload, validateApplication, type FieldErrors } from "./validation";

// PRIVASI: action ini menerima data pribadi dan berkas pelamar.
// Jangan panggil console.* di sini, dan jangan sertakan isi field/berkas di pesan error.

const GENERIC_ERROR = "Lamaran belum dapat dikirim karena gangguan sistem. Silakan coba lagi beberapa saat lagi.";
const INVALID_DATA = "Data lamaran belum valid. Periksa kembali isian Anda.";
const JOB_NOT_FOUND = "Lowongan tidak ditemukan atau sudah tidak menerima lamaran.";
const JOB_CLOSED = "Lowongan ini sudah ditutup dan tidak menerima lamaran lagi.";
const TOO_MANY = "Terlalu banyak permintaan. Silakan coba lagi beberapa saat lagi; isian Anda tetap tersimpan di form.";
const TOO_LARGE = "Ukuran lamaran terlalu besar. Perkecil pas foto, surat lamaran, atau lampiran lalu kirim lagi.";
const TOTAL_TOO_LARGE =
  "Total ukuran semua berkas (pas foto, surat lamaran, dan lampiran) maksimal 5 MB. Hapus atau perkecil lampiran.";

// Pesan 422 dari HRIS (bahasa Indonesia, README 7.1) diteruskan, kecuali email yang sengaja netral: portal
// tidak boleh dipakai untuk mengecek apakah seseorang pernah melamar. Pesan portal hanya cadangan bila kosong.
const API_FIELD_ERROR = "Data pada kolom ini tidak valid.";
const API_EMAIL_ERROR = "Email ini belum dapat digunakan. Periksa kembali atau gunakan email lain.";
const PHOTO_ERROR = "Pas foto harus berupa JPG atau PNG, maksimal 1 MB.";
const COVER_LETTER_ERROR = "Surat lamaran harus berupa PDF, maksimal 1 MB.";

const fail = (fieldErrors: FieldErrors, formError: string | null = null): ApplyState => ({
  status: "error",
  fieldErrors,
  formError,
});

/** Nama berkas untuk tampilan di HRIS: tanpa path, karakter sederhana, ekstensi sesuai isi, ≤200. */
function safeFilename(name: string, fallback: string, ext: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "").replace(/\.[^.]*$/, "");
  const cleaned = base.replace(/[^\w.\- ]+/g, "_").replace(/^[.\s]+/, "").trim().slice(0, 200 - ext.length);
  return `${cleaned || fallback}${ext}`;
}

type Upload = { filename: string; content_base64: string };

/** Pas foto wajib: JPG/PNG (dari isi berkas), ≤ LIMITS.photoMaxBytes. */
async function readPhoto(value: FormDataEntryValue | null): Promise<Upload | string> {
  if (!(value instanceof File) || value.size === 0) return "Unggah pas foto Anda.";
  if (value.size > LIMITS.photoMaxBytes) return "Ukuran pas foto maksimal 1 MB.";
  const bytes = Buffer.from(await value.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (!isJpeg && !isPng) return "Pas foto harus berupa JPG atau PNG.";
  return {
    filename: safeFilename(value.name, "pas-foto", isPng ? ".png" : ".jpg"),
    content_base64: bytes.toString("base64"),
  };
}

/** Surat lamaran opsional: PDF (dari isi berkas), ≤ LIMITS.coverLetterMaxBytes. `null` bila tidak diunggah. */
async function readCoverLetter(value: FormDataEntryValue | null): Promise<Upload | null | string> {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > LIMITS.coverLetterMaxBytes) return "Ukuran surat lamaran maksimal 1 MB.";
  const bytes = Buffer.from(await value.arrayBuffer());
  if (bytes.subarray(0, 4).toString("latin1") !== "%PDF") return "Surat lamaran harus berupa PDF.";
  return {
    filename: safeFilename(value.name, "surat-lamaran", ".pdf"),
    content_base64: bytes.toString("base64"),
  };
}

/**
 * Lampiran tambahan opsional (kontrak 1.1): pasangan `attachment_type` + `attachment_file` per baris.
 * PDF/JPG/PNG (dari isi berkas), ≤ LIMITS.attachmentMaxBytes, maks. LIMITS.attachmentMaxCount.
 * Error memakai key HRIS: `attachments`, `attachments.{i}`, `attachments.{i}.type`.
 */
async function readAttachments(formData: FormData): Promise<{ uploads: AttachmentUpload[]; errors: FieldErrors }> {
  const types = formData.getAll("attachment_type");
  const files = formData.getAll("attachment_file");
  const errors: FieldErrors = {};
  if (types.length !== files.length) return { uploads: [], errors: { attachments: ["Data lampiran tidak lengkap."] } };
  if (files.length > LIMITS.attachmentMaxCount) {
    return { uploads: [], errors: { attachments: [`Lampiran maksimal ${LIMITS.attachmentMaxCount} berkas.`] } };
  }

  const uploads: AttachmentUpload[] = [];
  for (const [i, file] of files.entries()) {
    const type = types[i];
    const isType = typeof type === "string" && Object.hasOwn(ATTACHMENT_TYPE_LABELS, type);
    if (!isType) errors[`attachments.${i}.type`] = ["Pilih jenis dokumen."];
    if (!(file instanceof File) || file.size === 0) {
      errors[`attachments.${i}`] = ["Pilih berkas, atau hapus baris lampiran ini."];
      continue;
    }
    if (file.size > LIMITS.attachmentMaxBytes) {
      errors[`attachments.${i}`] = [`Lampiran #${i + 1} maksimal 2 MB.`];
      continue;
    }
    const bytes = Buffer.from(await file.arrayBuffer());
    const isPdf = bytes.subarray(0, 4).toString("latin1") === "%PDF";
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    if (!isPdf && !isJpeg && !isPng) {
      errors[`attachments.${i}`] = [`Lampiran #${i + 1} harus berupa PDF, JPG, atau PNG.`];
      continue;
    }
    if (!isType) continue;
    uploads.push({
      type: type as AttachmentType,
      filename: safeFilename(file.name, "lampiran", isPdf ? ".pdf" : isPng ? ".png" : ".jpg"),
      content_base64: bytes.toString("base64"),
    });
  }
  return { uploads, errors };
}

/** Error 422 HRIS → state form. Pesan server diteruskan, kecuali `email` (netral) dan `job_slug` (pesan umum). */
function fromValidationError(apiErrors: Record<string, string[]>): ApplyState {
  const fieldErrors: FieldErrors = {};
  let formError: string | null = null;
  for (const key of Object.keys(apiErrors)) {
    const raw = apiErrors[key];
    const messages = Array.isArray(raw) ? raw.filter((m) => typeof m === "string" && m.trim() !== "") : [];
    const orFallback = (fallback: string) => (messages.length > 0 ? messages : [fallback]);
    if (key === "job_slug") formError = JOB_CLOSED;
    else if (key === "email") fieldErrors.email = [API_EMAIL_ERROR];
    else if (key === "photo") fieldErrors.photo = orFallback(PHOTO_ERROR);
    else if (key === "cover_letter") fieldErrors.cover_letter = orFallback(COVER_LETTER_ERROR);
    else {
      fieldErrors[key] = orFallback(API_FIELD_ERROR);
      // Key yang tidak dikenal form tidak punya tempat tampil: beri pesan umum juga.
      if (!isKnownErrorKey(key)) formError ??= INVALID_DATA;
    }
  }
  if (!formError && Object.keys(fieldErrors).length === 0) formError = INVALID_DATA;
  return fail(fieldErrors, formError);
}

export async function submitApplicationAction(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  // 1. Payload JSON dari client: tidak dipercaya.
  const raw = formData.get("payload");
  let parsed: unknown;
  try {
    parsed = typeof raw === "string" ? JSON.parse(raw) : null;
  } catch {
    parsed = null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return fail({}, INVALID_DATA);

  const payload = normalizePayload(parsed);
  const today = todayInJakarta();

  // 2. Lowongan dicek ulang dari sumber tepercaya.
  const slug = payload.job_slug;
  if (typeof slug !== "string" || !isValidSlug(slug)) return fail({}, JOB_NOT_FOUND);
  let job;
  try {
    job = await getJob(slug);
  } catch {
    return fail({}, GENERIC_ERROR);
  }
  if (!job) return fail({}, JOB_NOT_FOUND);
  if (isJobClosed(job.close_date, today)) return fail({}, JOB_CLOSED);

  // 3. Validasi isian + berkas (semua kesalahan dikembalikan sekaligus).
  const errors = validateApplication(payload, today);
  const photo = await readPhoto(formData.get("photo"));
  if (typeof photo === "string") errors.photo = [photo];
  const coverLetter = await readCoverLetter(formData.get("cover_letter"));
  if (typeof coverLetter === "string") errors.cover_letter = [coverLetter];
  const attachments = await readAttachments(formData);
  Object.assign(errors, attachments.errors);
  const totalBytes = [photo, coverLetter, ...attachments.uploads].reduce(
    (n, f) => n + (f && typeof f === "object" ? Buffer.byteLength(f.content_base64, "base64") : 0),
    0,
  );
  if (totalBytes > LIMITS.filesTotalMaxBytes) errors.attachments ??= [TOTAL_TOO_LARGE];
  if (errors.job_slug) {
    delete errors.job_slug;
    return fail(errors, JOB_NOT_FOUND);
  }
  if (Object.keys(errors).length > 0 || typeof photo === "string" || typeof coverLetter === "string") {
    return fail(errors);
  }

  // Lolos validasi: consent pasti true dan semua field sesuai kontrak.
  const body: ApplicationRequest = {
    ...(payload as Omit<ApplicationRequest, "photo" | "cover_letter" | "consent">),
    job_slug: job.slug,
    consent: true,
    photo,
    cover_letter: coverLetter,
    // Tanpa lampiran: field tidak dikirim (kompatibel dengan kontrak 1.0).
    ...(attachments.uploads.length > 0 ? { attachments: attachments.uploads } : {}),
  };

  // 4. Jaga body ≤ 7 MB sebelum API dipanggil (README 5.6).
  if (Buffer.byteLength(JSON.stringify(body), "utf8") > LIMITS.bodyMaxBytes) return fail({}, TOO_LARGE);

  // 5. Kirim. Tidak ada retry otomatis (README 7.2).
  try {
    const result = await submitApplication(body);
    return { status: "success", referenceCode: result.reference_code, statusLabel: result.status.label };
  } catch (err) {
    if (!(err instanceof CareerApiError)) return fail({}, GENERIC_ERROR);
    if (err.status === 422) return fromValidationError(err.fieldErrors ?? {});
    if (err.status === 429) return fail({}, TOO_MANY);
    if (err.status === 413) return fail({}, TOO_LARGE); // dicek ulang di klien API, tanpa memanggil HRIS
    // 0 = koneksi putus/timeout setelah POST mungkin terkirim, atau 2xx dengan respons tak terbaca.
    if (err.status === 0) return fail({}, SUBMIT_UNCERTAIN_MESSAGE);
    return fail({}, GENERIC_ERROR);
  }
}
