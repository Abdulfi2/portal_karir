/**
 * Error dari API career. `message` aman ditampilkan ke pelamar: tidak memuat
 * body request, header, atau data pribadi.
 *
 * `status`:
 * - kode HTTP dari HRIS (401, 404, 422, 429, 5xx, ...);
 * - 503 bila layanan belum dikonfigurasi atau GET tidak bisa terhubung;
 * - 502 bila respons HRIS bukan JSON yang diharapkan;
 * - 0 bila koneksi POST putus/timeout setelah request mungkin terkirim (hasil tidak pasti).
 */
export class CareerApiError extends Error {
  readonly status: number;
  /** Terisi untuk 422: key notasi titik persis dari HRIS (mis. "cv.education.0.level") → daftar pesan. */
  readonly fieldErrors: Record<string, string[]> | null;
  /** Detik dari header Retry-After pada 429; null bila tidak ada. */
  readonly retryAfter: number | null;

  constructor(
    status: number,
    message: string,
    fieldErrors: Record<string, string[]> | null = null,
    retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "CareerApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.retryAfter = retryAfter;
  }
}
