"use server";

import { CareerApiError, getJob, submitApplication } from "@/lib/career/client";

import {
  FIELDS,
  MAX_COVER_LETTER_CHARS,
  MAX_CV_BYTES,
  MAX_CV_LABEL,
  isJobClosed,
  todayInJakarta,
  type ApplyState,
  type FieldErrors,
  type FieldName,
  type FormValues,
} from "./shared";

// PRIVASI: action ini menerima data pribadi dan berkas pelamar.
// Jangan panggil console.* di sini, dan jangan sertakan isi field/berkas di pesan error.

const GENERIC_ERROR = "Lamaran belum dapat dikirim karena gangguan sistem. Silakan coba lagi beberapa saat lagi.";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// No. HP Indonesia: 08…, 628…, atau +628…, total 9–13 digit setelah awalan 0/62.
const PHONE_RE = /^(?:\+62|62|0)8\d{7,11}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").trim() : "";
}

function isRealDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Nama berkas aman: tanpa path, karakter sederhana, berakhiran .pdf. */
function safePdfName(name: string): string {
  const base = (name.split(/[\\/]/).pop() ?? "").replace(/\.pdf$/i, "");
  const cleaned = base.replace(/[^\w.\- ]+/g, "_").trim().slice(0, 100);
  return `${cleaned || "cv"}.pdf`;
}

async function isPdf(file: File): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  // "%PDF"
  return head.length === 4 && head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
}

// Pesan 422 dari HRIS tidak diteruskan apa adanya (bisa berbahasa Inggris atau membocorkan
// bahwa email sudah pernah melamar). Email sengaja memakai kalimat netral.
const API_FIELD_ERROR = "Data pada kolom ini tidak valid.";
const API_EMAIL_ERROR = "Email ini belum dapat digunakan. Periksa kembali atau gunakan email lain.";

/** Petakan kunci error API (mis. "cv.contentBase64") ke field form. */
function toField(key: string): FieldName | null {
  const head = key.split(".")[0];
  return (FIELDS as readonly string[]).includes(head) ? (head as FieldName) : null;
}

export async function submitApplicationAction(_prev: ApplyState, formData: FormData): Promise<ApplyState> {
  const values: FormValues = {
    fullName: text(formData, "fullName"),
    email: text(formData, "email").toLowerCase(),
    phone: text(formData, "phone").replace(/[\s\-().]/g, ""),
    birthDate: text(formData, "birthDate"),
    address: text(formData, "address"),
    coverLetter: text(formData, "coverLetter"),
    consent: formData.get("consent") === "1",
  };
  const fail = (fieldErrors: FieldErrors, message: string | null = null): ApplyState => ({
    status: "error",
    message,
    fieldErrors,
    values,
  });

  // Lowongan dicek ulang dari sumber tepercaya; slug dari form tidak dipercaya begitu saja.
  const slug = text(formData, "jobSlug");
  const job = slug ? await getJob(slug).catch(() => undefined) : null;
  if (job === undefined) return fail({}, GENERIC_ERROR);
  if (!job) return fail({}, "Lowongan tidak ditemukan.");
  if (isJobClosed(job.closesAt)) return fail({}, "Lowongan ini sudah ditutup dan tidak menerima lamaran lagi.");

  const errors: FieldErrors = {};

  if (values.fullName.length < 2) errors.fullName = "Isi nama lengkap Anda.";
  else if (values.fullName.length > 100) errors.fullName = "Nama lengkap maksimal 100 karakter.";

  if (!values.email) errors.email = "Isi alamat email Anda.";
  else if (values.email.length > 254 || !EMAIL_RE.test(values.email)) errors.email = "Format email tidak valid, contoh: nama@contoh.id.";

  if (!values.phone) errors.phone = "Isi nomor HP Anda.";
  else if (!PHONE_RE.test(values.phone)) errors.phone = "Nomor HP tidak valid, contoh: 081234567890.";

  if (!values.birthDate) errors.birthDate = "Isi tanggal lahir Anda.";
  else if (!isRealDate(values.birthDate) || values.birthDate < "1900-01-01" || values.birthDate >= todayInJakarta())
    errors.birthDate = "Tanggal lahir tidak valid.";

  if (values.address.length < 10) errors.address = "Isi alamat lengkap Anda (minimal 10 karakter).";
  else if (values.address.length > 500) errors.address = "Alamat maksimal 500 karakter.";

  if (values.coverLetter.length > MAX_COVER_LETTER_CHARS)
    errors.coverLetter = `Surat lamaran maksimal ${MAX_COVER_LETTER_CHARS.toLocaleString("id-ID")} karakter.`;

  const cv = formData.get("cv");
  if (!(cv instanceof File) || cv.size === 0) errors.cv = "Unggah CV Anda dalam format PDF.";
  else if (cv.size > MAX_CV_BYTES) errors.cv = `Ukuran CV maksimal ${MAX_CV_LABEL}.`;
  else if (!(await isPdf(cv))) errors.cv = "CV harus berupa berkas PDF.";

  if (!values.consent) errors.consent = "Centang persetujuan pemrosesan data untuk melanjutkan.";

  if (Object.keys(errors).length > 0 || !(cv instanceof File)) return fail(errors);

  try {
    const result = await submitApplication({
      jobSlug: job.slug,
      fullName: values.fullName,
      email: values.email,
      phone: values.phone,
      birthDate: values.birthDate,
      address: values.address,
      cv: {
        filename: safePdfName(cv.name),
        mimeType: "application/pdf",
        contentBase64: Buffer.from(await cv.arrayBuffer()).toString("base64"),
      },
      // ASUMSI: API menerima surat lamaran sebagai berkas (ApplicationFile), jadi teks dikirim sebagai .txt.
      ...(values.coverLetter && {
        coverLetter: {
          filename: "surat-lamaran.txt",
          mimeType: "text/plain",
          contentBase64: Buffer.from(values.coverLetter, "utf8").toString("base64"),
        },
      }),
      consent: true,
    });
    // Hanya kode yang dikembalikan ke client.
    return { status: "success", kode: result.kode };
  } catch (err) {
    if (err instanceof CareerApiError && err.status === 422 && err.fieldErrors) {
      const apiErrors: FieldErrors = {};
      let general = false;
      for (const [key, messages] of Object.entries(err.fieldErrors)) {
        if (!messages[0]) continue;
        const field = toField(key);
        if (!field) general = true;
        else apiErrors[field] ??= field === "email" ? API_EMAIL_ERROR : API_FIELD_ERROR;
      }
      const message =
        general || Object.keys(apiErrors).length === 0 ? "Data lamaran belum valid. Periksa kembali isian Anda." : null;
      return fail(apiErrors, message);
    }
    if (err instanceof CareerApiError && err.status === 429) return fail({}, err.message);
    return fail({}, GENERIC_ERROR);
  }
}
