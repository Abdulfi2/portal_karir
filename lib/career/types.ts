// ASUMSI: bentuk JSON respons/error API career HRIS belum dikonfirmasi.
// Semua tipe di file ini adalah tebakan yang masuk akal dan HARUS dicocokkan
// dengan API sebenarnya. Asumsi spesifik ditandai "ASUMSI" di bawah.

export type EmploymentType = "tetap" | "kontrak" | "magang" | "relawan"; // ASUMSI

/** Item pada GET /api/v1/career/jobs. ASUMSI: respons dibungkus `{ data: JobListItem[] }`. */
export interface JobListItem {
  slug: string;
  title: string;
  department: string;
  location: string;
  employmentType: EmploymentType;
  /** ISO 8601 (YYYY-MM-DD). ASUMSI. */
  closesAt: string | null;
  /** ISO 8601. ASUMSI. */
  publishedAt: string;
}

/** GET /api/v1/career/jobs/{slug}. ASUMSI: respons dibungkus `{ data: JobDetail }`. */
export interface JobDetail extends JobListItem {
  /** HTML atau teks biasa? ASUMSI: teks biasa, paragraf dipisah "\n\n". */
  description: string;
  responsibilities: string[];
  requirements: string[];
  /** Jumlah posisi dibuka (kuota dari MPP). ASUMSI. */
  quota: number;
}

/** Berkas yang dikirim sebagai base64 (tanpa prefix `data:`). ASUMSI. */
export interface ApplicationFile {
  filename: string;
  mimeType: string;
  contentBase64: string;
}

/** Body POST /api/v1/career/applications. ASUMSI: nama field. */
export interface ApplicationInput {
  jobSlug: string;
  fullName: string;
  email: string;
  phone: string;
  /** YYYY-MM-DD */
  birthDate: string;
  address: string;
  /** CV wajib (seleksi awal wajib CV). */
  cv: ApplicationFile;
  coverLetter?: ApplicationFile;
  /** Wajib `true`. */
  consent: true;
}

/** Respons sukses POST applications. ASUMSI: `{ data: ApplicationResult }`. */
export interface ApplicationResult {
  /** Kode lamaran, mis. "LMR-2026-0001". ASUMSI format. */
  kode: string;
  submittedAt: string;
}

/** Tahapan berurutan sesuai README (PM/BSD/01 Rev 02), plus `ditolak`. ASUMSI: nilai string. */
export const APPLICATION_STAGES = [
  "lamaran",
  "seleksi_awal",
  "wawancara_1",
  "pilihan_manajer",
  "wawancara_2",
  "evaluasi",
  "terpilih",
  "background_check",
  "penawaran",
  "diterima",
] as const;

export type ApplicationStage = (typeof APPLICATION_STAGES)[number] | "ditolak";

export const STAGE_LABELS: Record<ApplicationStage, string> = {
  lamaran: "Lamaran diterima",
  seleksi_awal: "Seleksi awal",
  wawancara_1: "Wawancara 1",
  pilihan_manajer: "Pilihan manajer",
  wawancara_2: "Wawancara 2",
  evaluasi: "Evaluasi",
  terpilih: "Terpilih",
  background_check: "Background check",
  penawaran: "Penawaran",
  diterima: "Diterima",
  ditolak: "Tidak dilanjutkan",
};

/** GET /api/v1/career/applications/{kode}. ASUMSI: `{ data: ApplicationStatus }`. */
export interface ApplicationStatus {
  kode: string;
  jobTitle: string;
  stage: ApplicationStage;
  /** Tahap terakhir yang dicapai sebelum ditolak; null jika tidak ditolak. ASUMSI. */
  rejectedAtStage: (typeof APPLICATION_STAGES)[number] | null;
  submittedAt: string;
  updatedAt: string;
}

/** ASUMSI: error 422 berbentuk Laravel `{ message, errors: { field: string[] } }`. */
export type FieldErrors = Record<string, string[]>;
