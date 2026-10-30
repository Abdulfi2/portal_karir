import type { EmploymentType } from "@/lib/career/types";

// Tanggal dari API berbentuk YYYY-MM-DD (lihat ASUMSI di lib/career/types.ts).
// Zona waktu dikunci ke WIB supaya hasil server tidak bergantung pada TZ mesin.
const TIME_ZONE = "Asia/Jakarta";

const dateFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: TIME_ZONE,
});

/** Ambil tanggal YYYY-MM-DD; ISO lengkap (berisi "T") dikonversi dulu ke tanggal WIB. */
export function toDateOnly(iso: string): string {
  if (iso.includes("T")) {
    const date = new Date(iso);
    if (!Number.isNaN(date.getTime())) return todayInJakarta(date);
  }
  return iso.slice(0, 10);
}

/** "30 November 2026". */
export function formatDate(iso: string): string {
  // Tengah hari WIB, supaya tanggal tidak bergeser saat diformat.
  return dateFormatter.format(new Date(`${toDateOnly(iso)}T12:00:00+07:00`));
}

/** Tanggal hari ini (WIB) sebagai YYYY-MM-DD. */
export function todayInJakarta(now: Date): string {
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

/** Lowongan ditutup bila hari ini sudah melewati tanggal penutupan (tanggal itu sendiri masih dibuka). */
export function isClosed(closesAt: string | null, today: string): boolean {
  return closesAt !== null && toDateOnly(closesAt) < today;
}

export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  tetap: "Karyawan Tetap",
  kontrak: "Kontrak",
  magang: "Magang",
  relawan: "Relawan",
};
