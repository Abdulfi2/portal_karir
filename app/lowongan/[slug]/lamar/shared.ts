// Dipakai bersama oleh halaman (server), form (client), dan Server Action.
// Jangan import apa pun yang server-only di sini.

import type { FieldErrors } from "./validation";

/**
 * Tautan kebijakan privasi di samping centang persetujuan.
 * URL resmi masih menunggu konfirmasi; selama `null`, form menampilkan teks tanpa tautan.
 */
export const PRIVACY_POLICY_URL: string | null = null;

export type ApplyState =
  | { status: "idle" }
  | {
      status: "error";
      /** Key titik seperti HRIS, mis. "cv.education.0.level". */
      fieldErrors: FieldErrors;
      /** Pesan umum di atas form (lowongan ditutup, 429, gangguan, hasil tidak pasti). */
      formError: string | null;
    }
  | { status: "success"; referenceCode: string; statusLabel: string };

/**
 * Hasil kirim tidak pasti (koneksi putus/timeout setelah POST mungkin terkirim). Dipakai Server Action
 * untuk status 0 dan oleh form bila panggilan action itu sendiri gagal. Jangan kirim ulang otomatis (README 7.2).
 */
export const SUBMIT_UNCERTAIN_MESSAGE =
  "Status pengiriman belum pasti karena koneksi terputus. Lamaran Anda mungkin sudah diterima. " +
  "Sebelum mengirim ulang, cek status dengan email Anda atau hubungi BSD.";

/** Tanggal hari ini (YYYY-MM-DD) di zona Asia/Jakarta. */
export function todayInJakarta(now: Date = new Date()): string {
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

/** Lowongan tutup bila `close_date` (hari terakhir, YYYY-MM-DD WIB) sudah lewat. `null` = tanpa batas. */
export function isJobClosed(closeDate: string | null, today: string = todayInJakarta()): boolean {
  return closeDate !== null && closeDate.slice(0, 10) < today;
}
