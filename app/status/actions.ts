"use server";

import "server-only";

import type { ApplicationStatusResponse } from "@/lib/career/career-api";
import { CareerApiError, getApplicationStatus } from "@/lib/career/client";
import { EMAIL_PATTERN } from "@/app/lowongan/[slug]/lamar/validation";

export type StatusFormState = {
  /** Nilai yang diketik pelamar, dikembalikan agar form tidak kosong setelah submit. */
  values: { kode: string; email: string };
  fieldErrors: { kode?: string; email?: string };
  /** Pesan umum (tidak cocok / terlalu banyak permintaan / layanan bermasalah). */
  error: string | null;
  result: ApplicationStatusResponse | null;
};

// Kontrak: "ZS-" + 8 huruf besar/angka (README 4.3). Kode tidak peka huruf besar/kecil.
const KODE_PATTERN = /^ZS-[A-Z0-9]{8}$/;
const EMAIL_MAX = 150;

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
  // API mencocokkan email dalam huruf kecil (README 4.4).
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const values = { kode, email };

  const fieldErrors: StatusFormState["fieldErrors"] = {};
  if (!kode) fieldErrors.kode = "Kode lamaran wajib diisi.";
  else if (!KODE_PATTERN.test(kode))
    fieldErrors.kode =
      "Format kode lamaran: ZS- diikuti 8 huruf atau angka, mis. ZS-7KQ2MXRA.";
  if (!email) fieldErrors.email = "Email wajib diisi.";
  else if (email.length > EMAIL_MAX || !EMAIL_PATTERN.test(email))
    fieldErrors.email = "Format email tidak valid.";

  if (fieldErrors.kode || fieldErrors.email) {
    return { values, fieldErrors, error: null, result: null };
  }

  try {
    const result = await getApplicationStatus(kode, email);
    if (!result) {
      // 404: kode/email tidak cocok ATAU data sudah dianonimkan. Pesan sengaja sama.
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
          err.status === 429
            ? "Terlalu banyak permintaan, coba lagi sebentar lagi."
            : "Status lamaran sedang tidak dapat dimuat. Silakan coba lagi beberapa saat lagi.",
        result: null,
      };
    }
    throw err;
  }
}
