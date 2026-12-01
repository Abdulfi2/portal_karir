/**
 * Contoh klien API karir HRIS untuk server Next.js (Server Action / Route Handler).
 * HANYA untuk server: secret tidak boleh masuk bundel browser. Di Next.js tambahkan
 * `import "server-only";` di baris pertama berkas tempat Anda menyalin kode ini.
 *
 * Variabel lingkungan:
 *   CAREER_API_BASE_URL  mis. https://hris.appzs.my.id   (tanpa /api, tanpa garis miring akhir)
 *   CAREER_API_KEY       diberikan admin HRIS
 *   CAREER_API_SECRET    diberikan admin HRIS
 *
 * Privasi: jangan console.log body, header, atau respons lamaran. Data pelamar tidak disimpan di portal.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";

import type {
  ApplicationCreatedResponse,
  ApplicationRequest,
  ApplicationStatusResponse,
  AttachmentType,
  AttachmentUpload,
  JobDetailResponse,
  JobListResponse,
  ValidationErrorResponse,
} from "./career-api";

const TIMEOUT_MS = 20_000;

export class CareerApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    /** Terisi untuk 422: key notasi titik → pesan. */
    readonly fieldErrors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "CareerApiError";
  }
}

function config() {
  const baseUrl = process.env.CAREER_API_BASE_URL?.replace(/\/+$/, "");
  const key = process.env.CAREER_API_KEY;
  const secret = process.env.CAREER_API_SECRET;
  if (!baseUrl || !key || !secret) throw new CareerApiError(503, "Layanan karir belum dikonfigurasi.");
  if (process.env.NODE_ENV === "production" && !baseUrl.startsWith("https://")) {
    throw new CareerApiError(503, "CAREER_API_BASE_URL wajib https di production.");
  }
  return { baseUrl, key, secret };
}

export interface SignedHeaders {
  "X-Career-Key": string;
  "X-Career-Timestamp": string;
  "X-Career-Nonce": string;
  "X-Career-Signature": string;
}

/**
 * Header tanda tangan untuk satu request.
 * payload = timestamp \n nonce \n METHOD \n path+query \n sha256hex(body)
 * signature = hex HMAC-SHA256(secret, payload)
 */
export function signRequest(opts: {
  method: "GET" | "POST";
  /** Path + query PERSIS seperti yang dikirim, mis. "/api/v1/career/jobs?page=2". */
  pathWithQuery: string;
  /** String body yang PERSIS dikirim; "" untuk GET. */
  body: string;
  key: string;
  secret: string;
  /** Hanya untuk uji; biarkan kosong di kode produksi. */
  timestamp?: string;
  nonce?: string;
}): SignedHeaders {
  const timestamp = opts.timestamp ?? Math.floor(Date.now() / 1000).toString(); // detik, bukan milidetik
  const nonce = opts.nonce ?? randomBytes(16).toString("hex"); // 32 karakter, baru untuk SETIAP request
  const bodyHash = createHash("sha256").update(opts.body, "utf8").digest("hex");
  const payload = [timestamp, nonce, opts.method, opts.pathWithQuery, bodyHash].join("\n");
  const signature = createHmac("sha256", opts.secret).update(payload, "utf8").digest("hex");

  return {
    "X-Career-Key": opts.key,
    "X-Career-Timestamp": timestamp,
    "X-Career-Nonce": nonce,
    "X-Career-Signature": signature,
  };
}

async function call<T>(
  method: "GET" | "POST",
  path: string,
  init: { body?: unknown; headers?: Record<string, string> } = {},
): Promise<T> {
  const { baseUrl, key, secret } = config();
  const url = new URL(baseUrl + path);
  // Serialisasi SEKALI; string yang sama dipakai untuk hash dan untuk dikirim.
  const body = init.body === undefined ? "" : JSON.stringify(init.body);
  // Portal menjaga body ≤ 7 MB; lebih dari itu tidak dikirim (README 5.6).
  if (Buffer.byteLength(body, "utf8") > 7 * 1024 * 1024) {
    throw new CareerApiError(413, "Ukuran lamaran terlalu besar. Perkecil pas foto, surat lamaran, atau lampiran.");
  }
  const signed = signRequest({ method, pathWithQuery: url.pathname + url.search, body, key, secret });

  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...init.headers,
        ...signed,
      },
      body: body || undefined,
      cache: "no-store",
      redirect: "error", // header bertanda tangan tidak boleh ikut ke host lain
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new CareerApiError(503, "Layanan karir tidak dapat dihubungi.");
  }

  const json = (await res.json().catch(() => null)) as unknown;

  if (res.ok) {
    if (json === null) throw new CareerApiError(502, "Respons layanan karir tidak valid.");
    return json as T;
  }
  if (res.status === 422) {
    const v = json as ValidationErrorResponse | null;
    throw new CareerApiError(422, v?.message ?? "Data tidak valid.", v?.errors ?? {});
  }
  // Pesan server untuk status lain hanya untuk diagnosis; jangan tampilkan apa adanya ke pelamar.
  throw new CareerApiError(res.status, (json as { message?: string } | null)?.message ?? `HTTP ${res.status}`);
}

export function getJobs(params: { unit?: string; q?: string; page?: number; per_page?: number } = {}) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") qs.set(k, String(v));
  const query = qs.toString();
  return call<JobListResponse>("GET", `/api/v1/career/jobs${query ? `?${query}` : ""}`);
}

/** Melempar CareerApiError 404 bila lowongan tidak ada atau sudah tidak tayang. */
export function getJob(slug: string) {
  return call<JobDetailResponse>("GET", `/api/v1/career/jobs/${encodeURIComponent(slug)}`);
}

/**
 * Kirim lamaran. Jangan diulang otomatis setelah timeout: bisa saja lamaran pertama sudah tersimpan,
 * dan percobaan kedua akan ditolak 422 pada key "email" (satu email per lowongan).
 */
export function submitApplication(body: ApplicationRequest) {
  return call<ApplicationCreatedResponse>("POST", "/api/v1/career/applications", { body });
}

/** Email dikirim lewat header agar tidak tercatat di log URL. 404 bila kode/email tidak cocok. */
export function getApplicationStatus(referenceCode: string, email: string) {
  return call<ApplicationStatusResponse>(
    "GET",
    `/api/v1/career/applications/${encodeURIComponent(referenceCode.trim().toUpperCase())}`,
    { headers: { "X-Applicant-Email": email.trim().toLowerCase() } },
  );
}

/**
 * Ubah pas foto (File dari FormData di Server Action) menjadi objek photo. Nama berkas asli pelamar
 * tidak diteruskan (bisa berisi path atau karakter aneh); HRIS tidak memakainya untuk menentukan jenis berkas.
 * Kompres/resize dilakukan di BROWSER sebelum form dikirim (lihat README); di sini hanya diperiksa ulang.
 */
export async function photoFromFile(file: File): Promise<ApplicationRequest["photo"]> {
  const bytes = Buffer.from(await file.arrayBuffer());
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isJpeg && !isPng) throw new CareerApiError(422, "Pas foto harus JPG atau PNG.", { photo: ["Pas foto harus JPG atau PNG."] });
  if (bytes.length > 1024 * 1024) throw new CareerApiError(422, "Pas foto maksimal 1 MB.", { photo: ["Pas foto maksimal 1 MB."] });

  return { filename: isPng ? "pas-foto.png" : "pas-foto.jpg", content_base64: bytes.toString("base64") };
}

/** Surat lamaran opsional (PDF). Kembalikan null bila pelamar tidak mengunggah apa pun. */
export async function coverLetterFromFile(file: File | null): Promise<ApplicationRequest["cover_letter"]> {
  if (!file || file.size === 0) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  const isPdf = bytes.subarray(0, 5).toString("latin1") === "%PDF-";
  if (!isPdf) throw new CareerApiError(422, "Surat lamaran harus berupa PDF.", { cover_letter: ["Surat lamaran harus berupa PDF."] });
  if (bytes.length > 1024 * 1024) throw new CareerApiError(422, "Surat lamaran maksimal 1 MB.", { cover_letter: ["Surat lamaran maksimal 1 MB."] });

  return { filename: "surat-lamaran.pdf", content_base64: bytes.toString("base64") };
}

/**
 * Lampiran tambahan opsional (sejak 1.1): PDF/JPG/PNG ≤2 MB per berkas, maks. 5, total semua berkas ≤5 MB (dicek HRIS).
 * `items` berasal dari FormData (jenis + File per baris). Baris tanpa berkas dilewati; kembalikan [] bila kosong.
 */
export async function attachmentsFromFiles(
  items: Array<{ type: AttachmentType; file: File | null }>,
): Promise<AttachmentUpload[]> {
  const filled = items.filter((item): item is { type: AttachmentType; file: File } => !!item.file && item.file.size > 0);
  if (filled.length > 5) throw new CareerApiError(422, "Lampiran maksimal 5 berkas.", { attachments: ["Lampiran maksimal 5 berkas."] });

  const result: AttachmentUpload[] = [];
  for (const [index, { type, file }] of filled.entries()) {
    const key = `attachments.${index}`;
    const fail = (message: string) => new CareerApiError(422, message, { [key]: [message] });
    const bytes = Buffer.from(await file.arrayBuffer());
    const isPdf = bytes.subarray(0, 5).toString("latin1") === "%PDF-";
    const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    const isPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    if (!isPdf && !isJpeg && !isPng) throw fail(`Lampiran #${index + 1} harus berupa PDF, JPG, atau PNG.`);
    if (bytes.length > 2 * 1024 * 1024) throw fail(`Lampiran #${index + 1} maksimal 2 MB.`);

    // Nama asli bisa berisi path atau karakter aneh: ambil nama dasarnya, buang karakter selain huruf/angka/spasi/-/_,
    // batasi panjangnya, lalu beri ekstensi sesuai isi berkas.
    const base = (file.name.split(/[\\/]/).pop() ?? "").replace(/\.[^.]*$/, "").replace(/[^\w\- ]+/g, "").trim().slice(0, 180) || "lampiran";
    result.push({ type, filename: `${base}.${isPdf ? "pdf" : isPng ? "png" : "jpg"}`, content_base64: bytes.toString("base64") });
  }

  return result;
}
