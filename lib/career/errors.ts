import type { FieldErrors } from "./types";

/**
 * Error dari API career. `message` aman ditampilkan ke pelamar: tidak memuat
 * body request, header, atau data pribadi.
 */
export class CareerApiError extends Error {
  readonly status: number;
  /** Terisi untuk 422 (validasi): nama field → daftar pesan. */
  readonly fieldErrors: FieldErrors | null;

  constructor(status: number, message: string, fieldErrors: FieldErrors | null = null) {
    super(message);
    this.name = "CareerApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}
