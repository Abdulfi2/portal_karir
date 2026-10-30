"use server";

import "server-only";

import { CareerApiError, getApplicationStatus } from "@/lib/career/client";
import type { ApplicationStatus } from "@/lib/career/types";

export type StatusFormState = {
  /** Nilai yang diketik pelamar, dikembalikan agar form tidak kosong setelah submit. */
  values: { kode: string; email: string };
  fieldErrors: { kode?: string; email?: string };
  /** Pesan umum (tidak cocok / layanan bermasalah). */
  error: string | null;
  result: ApplicationStatus | null;
};

// ASUMSI: kode lamaran hanya berisi huruf, angka, dan tanda hubung (mis. LMR-2026-0001).
const KODE_PATTERN = /^[A-Z0-9-]{1,32}$/;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Cek status lamaran. Email hanya dikirim lewat body POST (bukan URL) dan
 * diteruskan ke API sebagai header. Jangan pernah me-log email.
 */
export async function checkStatus(
  _prev: StatusFormState,
  formData: FormData,
): Promise<StatusFormState> {
  const kode = String(formData.get("kode") ?? "")
    .trim()
    .toUpperCase();
  // ASUMSI: API mencocokkan email tanpa membedakan huruf besar/kecil.
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const values = { kode, email };

  const fieldErrors: StatusFormState["fieldErrors"] = {};
  if (!kode) fieldErrors.kode = "Kode lamaran wajib diisi.";
  else if (!KODE_PATTERN.test(kode))
    fieldErrors.kode =
      "Kode lamaran hanya berisi huruf, angka, dan tanda hubung.";
  if (!email) fieldErrors.email = "Email wajib diisi.";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email))
    fieldErrors.email = "Format email tidak valid.";

  if (fieldErrors.kode || fieldErrors.email) {
    return { values, fieldErrors, error: null, result: null };
  }

  try {
    const result = await getApplicationStatus(kode, email);
    if (!result) {
      return {
        values,
        fieldErrors: {},
        error:
          "Kode atau email tidak cocok. Periksa kembali data yang Anda masukkan.",
        result: null,
      };
    }
    return { values, fieldErrors: {}, error: null, result };
  } catch (err) {
    if (err instanceof CareerApiError) {
      return {
        values,
        fieldErrors: {},
        error:
          "Status lamaran sedang tidak dapat dimuat. Silakan coba lagi beberapa saat lagi.",
        result: null,
      };
    }
    throw err;
  }
}
