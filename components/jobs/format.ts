// Tanggal dari API berbentuk YYYY-MM-DD (open_date, close_date).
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

/** "30 November 2026". Nilai yang bukan tanggal valid dikembalikan apa adanya (format() melempar RangeError). */
export function formatDate(iso: string): string {
  // Tengah hari WIB, supaya tanggal tidak bergeser saat diformat.
  const date = new Date(`${toDateOnly(iso)}T12:00:00+07:00`);
  return Number.isNaN(date.getTime()) ? iso : dateFormatter.format(date);
}

/** Tanggal hari ini (WIB) sebagai YYYY-MM-DD. */
export function todayInJakarta(now: Date): string {
  // en-CA memformat tanggal sebagai YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

/** Lowongan ditutup bila hari ini sudah melewati close_date (tanggal itu sendiri masih dibuka). */
export function isClosed(closeDate: string | null, today: string): boolean {
  return closeDate !== null && toDateOnly(closeDate) < today;
}
