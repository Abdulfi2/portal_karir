import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { CareerApiError } from "./errors";
import {
  mockGetApplicationStatus,
  mockGetJob,
  mockGetJobs,
  mockSubmitApplication,
} from "./mock";
import { signRequest } from "./signature";
import type {
  ApplicationInput,
  ApplicationResult,
  ApplicationStatus,
  FieldErrors,
  JobDetail,
  JobListItem,
} from "./types";

export { CareerApiError } from "./errors";

// Data pelamar (kontak, tanggal lahir, alamat, berkas) TIDAK BOLEH di-log atau di-cache.
// Modul ini sengaja tidak memanggil console.* sama sekali.

const TIMEOUT_MS = 15_000;

/** Tag cache untuk revalidateTag() bila perlu menyegarkan daftar/detail lowongan. */
export const JOBS_CACHE_TAG = "career-jobs";
export const jobCacheTag = (slug: string) => `career-job:${slug}`;

const NOT_CONFIGURED = "Layanan karir belum dikonfigurasi.";

function isMockMode(): boolean {
  const production = process.env.NODE_ENV === "production";
  if (process.env.CAREER_API_MOCK === "1") {
    // Di production, mock hanya boleh bila diizinkan eksplisit; selain itu dianggap salah konfigurasi.
    if (production && process.env.CAREER_API_ALLOW_MOCK_IN_PROD !== "1") throw new CareerApiError(503, NOT_CONFIGURED);
    return true;
  }
  return !process.env.CAREER_API_BASE_URL && !production;
}

/** Slug lowongan yang sah: huruf kecil, angka, dan tanda hubung. */
export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9-]{1,100}$/.test(slug);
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

interface RequestOptions {
  body?: unknown;
  headers?: Record<string, string>;
  /** Kembalikan null alih-alih melempar error untuk 404. */
  nullOn404?: boolean;
}

async function request<T>(method: "GET" | "POST", path: string, opts: RequestOptions = {}): Promise<T | null> {
  const { baseUrl, key, secret } = config();
  const url = new URL(baseUrl + path);
  const body = opts.body === undefined ? "" : JSON.stringify(opts.body);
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
    throw new CareerApiError(503, "Layanan karir sedang tidak dapat dihubungi. Coba lagi nanti.");
  }

  if (res.status === 404 && opts.nullOn404) return null;
  if (!res.ok) throw await toError(res);

  // ASUMSI: respons sukses dibungkus `{ data: ... }`.
  let json: { data: T };
  try {
    json = (await res.json()) as { data: T };
  } catch {
    throw new CareerApiError(502, "Respons layanan karir tidak valid.");
  }
  return json.data;
}

async function toError(res: Response): Promise<CareerApiError> {
  if (res.status === 422) {
    // ASUMSI: format validasi Laravel `{ message, errors: { field: string[] } }`.
    const json = (await res.json().catch(() => null)) as { message?: string; errors?: FieldErrors } | null;
    return new CareerApiError(422, json?.message ?? "Data yang dikirim tidak valid.", json?.errors ?? {});
  }
  // Pesan server untuk status lain tidak diteruskan, supaya tidak ada detail internal yang bocor.
  const messages: Record<number, string> = {
    401: "Layanan karir menolak autentikasi.",
    403: "Layanan karir menolak autentikasi.",
    404: "Data tidak ditemukan.",
    429: "Terlalu banyak permintaan. Coba lagi beberapa saat lagi.",
  };
  return new CareerApiError(res.status, messages[res.status] ?? "Terjadi kesalahan pada layanan karir. Coba lagi nanti.");
}

/** Daftar lowongan jalur terbuka. Di-cache beberapa menit. */
export async function getJobs(): Promise<JobListItem[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(JOBS_CACHE_TAG);

  if (isMockMode()) return mockGetJobs();
  return (await request<JobListItem[]>("GET", "/api/v1/career/jobs")) ?? [];
}

/** Detail lowongan; null bila slug tidak ada (404). Di-cache beberapa menit. */
export async function getJob(slug: string): Promise<JobDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(JOBS_CACHE_TAG, jobCacheTag(slug));

  if (!isValidSlug(slug)) return null;
  if (isMockMode()) return mockGetJob(slug);
  return request<JobDetail>("GET", `/api/v1/career/jobs/${encodeURIComponent(slug)}`, { nullOn404: true });
}

/** Kirim lamaran. Tidak di-cache. Melempar CareerApiError (422 berisi fieldErrors). */
export async function submitApplication(input: ApplicationInput): Promise<ApplicationResult> {
  if (isMockMode()) return mockSubmitApplication(input);
  const result = await request<ApplicationResult>("POST", "/api/v1/career/applications", { body: input });
  if (!result) throw new CareerApiError(502, "Respons layanan karir tidak valid.");
  return result;
}

/** Cek status lamaran. Tidak di-cache. null bila kode/email tidak cocok (404). */
export async function getApplicationStatus(kode: string, email: string): Promise<ApplicationStatus | null> {
  if (isMockMode()) return mockGetApplicationStatus(kode, email);
  return request<ApplicationStatus>("GET", `/api/v1/career/applications/${encodeURIComponent(kode.trim())}`, {
    headers: { "X-Applicant-Email": email.trim() },
    nullOn404: true,
  });
}
