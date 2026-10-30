// Dipakai bersama oleh halaman (server), form (client), dan Server Action.
// Jangan import apa pun yang server-only di sini.

import { toDateOnly } from "@/components/jobs/format";

/** Batas ukuran CV. Satu-satunya sumber angka ini (lihat juga bodySizeLimit di next.config.ts). */
export const MAX_CV_BYTES = 2 * 1024 * 1024;
export const MAX_CV_LABEL = "2 MB";

/** Batas panjang surat lamaran (karakter). */
export const MAX_COVER_LETTER_CHARS = 5000;

export const FIELDS = [
  "fullName",
  "email",
  "phone",
  "birthDate",
  "address",
  "cv",
  "coverLetter",
  "consent",
] as const;

export type FieldName = (typeof FIELDS)[number];

export const FIELD_LABELS: Record<FieldName, string> = {
  fullName: "Nama lengkap",
  email: "Email",
  phone: "No. HP",
  birthDate: "Tanggal lahir",
  address: "Alamat",
  cv: "CV",
  coverLetter: "Surat lamaran",
  consent: "Persetujuan data",
};

/** Nilai yang dikembalikan ke form saat gagal (tanpa berkas). */
export interface FormValues {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  address: string;
  coverLetter: string;
  consent: boolean;
}

export type FieldErrors = Partial<Record<FieldName, string>>;

export type ApplyState =
  | { status: "idle" }
  | {
      status: "error";
      /** Pesan umum (bukan per field), mis. layanan tidak dapat dihubungi. */
      message: string | null;
      fieldErrors: FieldErrors;
      values: FormValues;
    }
  | { status: "success"; kode: string };

/** Tanggal hari ini (YYYY-MM-DD) di zona Asia/Jakarta. */
export function todayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

/** Lowongan tutup bila `closesAt` (hari terakhir, tanggal WIB) sudah lewat. */
export function isJobClosed(closesAt: string | null): boolean {
  return closesAt !== null && toDateOnly(closesAt) < todayInJakarta();
}
