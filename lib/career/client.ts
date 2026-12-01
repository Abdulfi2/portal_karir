import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type {
  ApplicationCreatedResponse,
  ApplicationRequest,
  ApplicationStatusResponse,
  JobDetail,
  JobDetailResponse,
  JobListResponse,
  JobSummary,
  ValidationErrorResponse,
} from "./career-api";
import { LIMITS } from "./career-api";
import { CareerApiError } from "./errors";
import {
  mockGetApplicationStatus,
  mockGetJob,
  mockGetJobs,
  mockSubmitApplication,
} from "./mock";
import { signRequest } from "./signature";

export { CareerApiError } from "./errors";

// Kontrak: docs/career-api/README.md.
// Data pelamar (kontak, tanggal lahir, alamat, berkas, email) TIDAK BOLEH di-log atau di-cache.
// Satu-satunya log di modul ini: status HTTP + nama endpoint untuk 401/403 (README bagian 7 & 9).

const TIMEOUT_MS = 15_000;
/** Jeda sebelum satu kali retry GET (README 7.2). */
const GET_RETRY_DELAY_MS = 1_000;
const JOBS_PER_PAGE = 50;
const JOBS_MAX_PAGES = 20;

/** Tag cache untuk revalidateTag() bila perlu menyegarkan daftar/detail lowongan. */
export const JOBS_CACHE_TAG = "career-jobs";
export const jobCacheTag = (slug: string) => `career-job:${slug}`;

const NOT_CONFIGURED = "Layanan karir belum dikonfigurasi.";
const UNREACHABLE = "Layanan karir sedang tidak dapat dihubungi. Coba lagi nanti.";
const UNCERTAIN =
  "Koneksi ke layanan karir terputus sehingga belum dapat dipastikan apakah lamaran sudah terkirim. Periksa email Anda atau hubungi kami sebelum mengirim ulang.";
const INVALID_RESPONSE = "Respons layanan karir tidak valid.";
const DISRUPTED = "Layanan karir sedang mengalami gangguan. Coba lagi nanti.";

function isMockMode(): boolean {
  const production = process.env.NODE_ENV === "production";
  if (process.env.CAREER_API_MOCK === "1") {
    // Di production, mock hanya boleh bila diizinkan eksplisit; selain itu dianggap salah konfigurasi.
    if (production && process.env.CAREER_API_ALLOW_MOCK_IN_PROD !== "1") throw new CareerApiError(503, NOT_CONFIGURED);
    return true;
  }
  return !process.env.CAREER_API_BASE_URL && !production;
}

/** Slug lowongan yang sah: huruf kecil, angka, dan tanda hubung, ≤120 (batas job_slug HRIS). */
export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9-]{1,120}$/.test(slug);
}

function config() {
  const baseUrl = process.env.CAREER_API_BASE_URL;
  const key = process.env.CAREER_API_KEY;
  const secret = process.env.CAREER_API_SECRET;
  if (!baseUrl || !key || !secret) {
    throw new CareerApiError(503, NOT_CONFIGURED);
  }
  // Di production, header bertanda tangan hanya boleh dikirim lewat https.
  if (process.env.NODE_ENV === "production" && !baseUrl.startsWith("https://")) {
    throw new CareerApiError(503, NOT_CONFIGURED);
  }
  return { baseUrl: baseUrl.replace(/\/+$/, ""), key, secret };
}

type Endpoint = "jobs" | "job-detail" | "applications" | "application-status";

interface RequestOptions {
  /** Nama endpoint untuk log (tanpa slug/kode/email). */
  endpoint: Endpoint;
  /** Body yang SUDAH di-JSON.stringify; string yang sama dipakai untuk hash dan untuk dikirim. */
  body?: string;
  headers?: Record<string, string>;
  /** Kembalikan null alih-alih melempar error untuk 404. */
  nullOn404?: boolean;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Satu panggilan API bertanda tangan. GET diulang sekali (tanda tangan baru) bila jaringan
 * gagal atau 5xx. POST tidak pernah diulang otomatis (README 7.2).
 */
async function request<T>(method: "GET" | "POST", path: string, opts: RequestOptions): Promise<T | null> {
  const { baseUrl, key, secret } = config();
  const url = new URL(baseUrl + path);
  const body = opts.body ?? "";
  const maxAttempts = method === "GET" ? 2 : 1;

  for (let attempt = 1; ; attempt++) {
    // Tanda tangan baru di setiap percobaan: nonce lama sudah hangus di HRIS.
    const signed = signRequest({ method, pathWithQuery: url.pathname + url.search, body, key, secret });

    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          ...(body ? { "Content-Type": "application/json" } : {}),
          ...opts.headers,
          ...signed,
        },
        body: body || undefined,
        cache: "no-store",
        // Jangan ikuti redirect: header X-Career-* / X-Applicant-Email tidak boleh terkirim ke host lain.
        redirect: "error",
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      if (attempt < maxAttempts) {
        await sleep(GET_RETRY_DELAY_MS);
        continue;
      }
      // POST: request mungkin sudah sampai dan tersimpan, jadi hasilnya tidak pasti.
      throw method === "POST" ? new CareerApiError(0, UNCERTAIN) : new CareerApiError(503, UNREACHABLE);
    }

    if (res.status >= 500 && attempt < maxAttempts) {
      await res.body?.cancel().catch(() => {});
      await sleep(GET_RETRY_DELAY_MS);
      continue;
    }

    if (res.status === 404 && opts.nullOn404) return null;
    if (!res.ok) throw await toError(res, opts.endpoint);

    try {
      return (await res.json()) as T;
    } catch {
      // POST 2xx yang body-nya gagal dibaca: lamaran kemungkinan sudah tersimpan, jadi hasilnya tidak pasti.
      throw method === "POST" ? new CareerApiError(0, UNCERTAIN) : new CareerApiError(502, INVALID_RESPONSE);
    }
  }
}

/** Retry-After berupa detik atau tanggal HTTP (RFC 9110). */
function parseRetryAfter(value: string | null): number | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  const date = Date.parse(trimmed);
  return Number.isNaN(date) ? null : Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

async function toError(res: Response, endpoint: Endpoint): Promise<CareerApiError> {
  if (res.status === 422) {
    // Format Laravel `{ message, errors }`. `message` tidak diurai (README 7.1); key `errors` diteruskan apa adanya.
    const json = (await res.json().catch(() => null)) as Partial<ValidationErrorResponse> | null;
    const errors = json?.errors && typeof json.errors === "object" ? json.errors : {};
    return new CareerApiError(422, "Data yang dikirim belum valid. Periksa kembali isian Anda.", errors);
  }
  await res.body?.cancel().catch(() => {});
  if (res.status === 401 || res.status === 403) {
    // Hanya status + nama endpoint (README 9). Penyebab umum: key/secret salah atau jam server melenceng.
    console.error(`[career-api] HTTP ${res.status} pada endpoint ${endpoint}`);
    return new CareerApiError(res.status, DISRUPTED);
  }
  if (res.status === 429) {
    return new CareerApiError(
      429,
      "Terlalu banyak permintaan. Coba lagi beberapa saat lagi.",
      null,
      parseRetryAfter(res.headers.get("Retry-After")),
    );
  }
  if (res.status === 404) return new CareerApiError(404, "Data tidak ditemukan.");
  // Pesan server untuk status lain tidak diteruskan, supaya tidak ada detail internal yang bocor.
  return new CareerApiError(res.status, DISRUPTED);
}

/** Semua lowongan jalur terbuka (mengikuti paginasi, per_page=50). Di-cache beberapa menit. */
export async function getJobs(): Promise<JobSummary[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(JOBS_CACHE_TAG);

  if (isMockMode()) return mockGetJobs();

  // Per slug: lowongan yang bergeser antarhalaman selama paginasi tidak muncul dua kali.
  const jobs = new Map<string, JobSummary>();
  // Batas keras: respons yang tidak konsisten (total tak tercapai) tidak membuat loop tanpa akhir.
  for (let page = 1; page <= JOBS_MAX_PAGES; page++) {
    const res = await request<JobListResponse>("GET", `/api/v1/career/jobs?per_page=${JOBS_PER_PAGE}&page=${page}`, {
      endpoint: "jobs",
    });
    if (!res || !Array.isArray(res.data) || typeof res.meta?.total !== "number") {
      throw new CareerApiError(502, INVALID_RESPONSE);
    }
    for (const job of res.data) if (!jobs.has(job.slug)) jobs.set(job.slug, job);
    if (res.data.length === 0 || jobs.size >= res.meta.total) break;
  }
  return [...jobs.values()];
}

/** Detail lowongan; null bila slug tidak valid atau tidak ada/ditutup (404). Di-cache beberapa menit. */
export async function getJob(slug: string): Promise<JobDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(JOBS_CACHE_TAG, jobCacheTag(slug));

  if (!isValidSlug(slug)) return null;
  if (isMockMode()) return mockGetJob(slug);
  const res = await request<JobDetailResponse>("GET", `/api/v1/career/jobs/${encodeURIComponent(slug)}`, {
    endpoint: "job-detail",
    nullOn404: true,
  });
  if (res === null) return null;
  if (!res.data || typeof res.data.slug !== "string") throw new CareerApiError(502, INVALID_RESPONSE);
  return res.data;
}

/**
 * Kirim lamaran. Tidak di-cache dan TIDAK diulang otomatis.
 * Melempar CareerApiError: 422 (fieldErrors), 429 (retryAfter), 0 (hasil tidak pasti), 413, 5xx, dll.
 */
export async function submitApplication(req: ApplicationRequest): Promise<ApplicationCreatedResponse> {
  if (isMockMode()) return mockSubmitApplication(req);

  // Serialisasi SEKALI: string ini yang di-hash untuk tanda tangan dan yang dikirim.
  const body = JSON.stringify(req);
  if (Buffer.byteLength(body, "utf8") > LIMITS.bodyMaxBytes) {
    throw new CareerApiError(413, "Ukuran lamaran terlalu besar. Perkecil pas foto, surat lamaran, atau lampiran.");
  }
  const res = await request<ApplicationCreatedResponse>("POST", "/api/v1/career/applications", {
    endpoint: "applications",
    body,
  });
  // 2xx tanpa kode lamaran: lamaran mungkin tersimpan, jadi diperlakukan sebagai hasil tidak pasti.
  if (!res || typeof res.reference_code !== "string") throw new CareerApiError(0, UNCERTAIN);
  return res;
}

/** Cek status lamaran. Tidak di-cache. null bila kode/email tidak cocok atau data sudah dianonimkan (404). */
export async function getApplicationStatus(code: string, email: string): Promise<ApplicationStatusResponse | null> {
  const normalizedCode = code.trim().toUpperCase();
  const normalizedEmail = email.trim().toLowerCase();
  if (isMockMode()) return mockGetApplicationStatus(normalizedCode, normalizedEmail);
  if (!/^[A-Z0-9-]{1,40}$/.test(normalizedCode)) return null;

  const res = await request<ApplicationStatusResponse>(
    "GET",
    `/api/v1/career/applications/${encodeURIComponent(normalizedCode)}`,
    {
      endpoint: "application-status",
      // Email lewat header (tidak ikut ditandatangani), bukan query string, supaya tidak tercatat di log URL.
      headers: { "X-Applicant-Email": normalizedEmail },
      nullOn404: true,
    },
  );
  if (res === null) return null;
  if (typeof res.reference_code !== "string" || !res.status) throw new CareerApiError(502, INVALID_RESPONSE);
  return res;
}
