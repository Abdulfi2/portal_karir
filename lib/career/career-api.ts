/**
 * Kontrak API karir HRIS LAZ Zakat Sukses, v1 (CV terstruktur, 2026-10-30).
 * Sumber kebenaran: docs/career-api/README.md di repo HRIS. Salin berkas ini apa adanya ke portal
 * (mis. lib/career/career-api.ts) dan ganti tipe tebakan di lib/career/types.ts.
 *
 * Semua nama field memakai snake_case, sama persis dengan JSON yang dikirim/diterima.
 */

// ---------------------------------------------------------------------------
// Nilai enum + label Indonesia untuk dropdown
// ---------------------------------------------------------------------------

export const GENDERS = ["M", "F"] as const;
export type Gender = (typeof GENDERS)[number];
export const GENDER_LABELS: Record<Gender, string> = {
  M: "Laki-laki",
  F: "Perempuan",
};

export const EDUCATION_LEVELS = ["SD", "SMP", "SMA", "SMK", "MA", "D1", "D2", "D3", "D4", "S1", "S2", "S3"] as const;
export type EducationLevel = (typeof EDUCATION_LEVELS)[number];
export const EDUCATION_LEVEL_LABELS: Record<EducationLevel, string> = {
  SD: "SD / MI",
  SMP: "SMP / MTs",
  SMA: "SMA",
  SMK: "SMK",
  MA: "MA (Madrasah Aliyah)",
  D1: "Diploma 1 (D1)",
  D2: "Diploma 2 (D2)",
  D3: "Diploma 3 (D3)",
  D4: "Diploma 4 / Sarjana Terapan (D4)",
  S1: "Sarjana (S1)",
  S2: "Magister (S2)",
  S3: "Doktor (S3)",
};

export const EMPLOYMENT_TYPES = ["tetap", "kontrak", "magang", "paruh_waktu", "lepas", "relawan"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  tetap: "Karyawan tetap",
  kontrak: "Kontrak",
  magang: "Magang",
  paruh_waktu: "Paruh waktu",
  lepas: "Pekerja lepas / freelance",
  relawan: "Relawan",
};

export const SKILL_LEVELS = ["dasar", "menengah", "mahir"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export const SKILL_LEVEL_LABELS: Record<SkillLevel, string> = {
  dasar: "Dasar",
  menengah: "Menengah",
  mahir: "Mahir",
};

export const LANGUAGE_LEVELS = ["dasar", "menengah", "mahir", "penutur_asli"] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];
export const LANGUAGE_LEVEL_LABELS: Record<LanguageLevel, string> = {
  dasar: "Dasar",
  menengah: "Menengah",
  mahir: "Mahir / fasih",
  penutur_asli: "Penutur asli",
};

/** Kode status publik lamaran (GET /applications/{code}). Label dari server boleh langsung ditampilkan. */
export const APPLICATION_STATUS_CODES = ["received", "in_process", "offer", "hired", "not_selected"] as const;
export type ApplicationStatusCode = (typeof APPLICATION_STATUS_CODES)[number];
export const APPLICATION_STATUS_LABELS: Record<ApplicationStatusCode, string> = {
  received: "Lamaran diterima, menunggu seleksi berkas",
  in_process: "Dalam proses seleksi",
  offer: "Penawaran kerja",
  hired: "Diterima",
  not_selected: "Belum lolos seleksi",
};

// ---------------------------------------------------------------------------
// Batas (cermin aturan server; server tetap penegak)
// ---------------------------------------------------------------------------

export const LIMITS = {
  /** Pas foto setelah didekode. Bawaan server 1024 KB (CAREER_API_PHOTO_MAX_KB). */
  photoMaxBytes: 1024 * 1024,
  /** Panjang base64 untuk photoMaxBytes. */
  photoMaxBase64Chars: 1_398_104,
  /** Surat lamaran PDF setelah didekode. Bawaan server 1024 KB (CAREER_API_DOCUMENT_MAX_KB). */
  coverLetterMaxBytes: 1024 * 1024,
  coverLetterMaxBase64Chars: 1_398_104,
  /** Lampiran tambahan (sejak 1.1) setelah didekode. Bawaan server 2048 KB (CAREER_API_ATTACHMENT_MAX_KB). */
  attachmentMaxBytes: 2 * 1024 * 1024,
  attachmentMaxBase64Chars: 2_796_204,
  /** Jumlah lampiran maksimal (CAREER_API_ATTACHMENT_MAX_COUNT). */
  attachmentMaxCount: 5,
  /** Jumlah semua berkas (foto + surat + lampiran) setelah didekode (CAREER_API_TOTAL_MAX_KB). */
  filesTotalMaxBytes: 5 * 1024 * 1024,
  /** Portal menjaga body JSON lamaran ≤ 7 MB (terbesar dengan batas bawaan ±7 MB; README 5.6). */
  bodyMaxBytes: 7 * 1024 * 1024,
  fullName: 150,
  email: 150,
  phone: 30,
  address: 500,
  birthPlace: 100,
  domicileCity: 100,
  summaryMin: 30,
  summaryMax: 1000,
  url: 200,
  expectedSalaryMax: 1_000_000_000,
  education: { min: 1, max: 10, institution: 150, major: 150, score: 10 },
  experiences: { max: 15, organization: 150, position: 100, description: 1000 },
  organizations: { max: 10, name: 150, role: 100, description: 500 },
  trainings: { max: 20, name: 150, organizer: 150, certificateNumber: 100 },
  skills: { min: 1, max: 30, name: 60 },
  languages: { max: 10, name: 50 },
  achievements: { max: 10, title: 150, description: 500 },
  references: { max: 3, name: 150, relationship: 100, organization: 150 },
  minYear: 1950,
  /** Usia minimal pelamar pada hari kirim. */
  minAge: 15,
} as const;

/** Regex nomor telepon yang dipakai server (pelamar dan referensi). */
export const PHONE_PATTERN = /^[0-9+\-\s()]+$/;

// ---------------------------------------------------------------------------
// Request: POST /api/v1/career/applications
// ---------------------------------------------------------------------------

/** Tanggal "YYYY-MM-DD". */
export type IsoDate = string;
/** Bulan "YYYY-MM". */
export type IsoMonth = string;

export interface PhotoUpload {
  /** Nama berkas untuk tampilan, mis. "pas-foto.jpg" (≤200). */
  filename: string;
  /** Base64 standar TANPA awalan "data:image/...;base64,". Isi asli harus JPG/PNG, ≤1 MB setelah didekode. */
  content_base64: string;
}

export interface CoverLetterUpload {
  /** Nama berkas untuk tampilan, mis. "surat-lamaran.pdf" (≤200). */
  filename: string;
  /** Base64 standar TANPA awalan "data:application/pdf;base64,". Isi asli harus PDF, ≤1 MB setelah didekode. */
  content_base64: string;
}

/** Jenis lampiran tambahan (sejak 1.1). KTP sengaja tidak ada. */
export type AttachmentType = "cv" | "sertifikat" | "transkrip" | "lainnya";

export const ATTACHMENT_TYPE_LABELS: Record<AttachmentType, string> = {
  cv: "CV (berkas)",
  sertifikat: "Sertifikat",
  transkrip: "Transkrip nilai",
  lainnya: "Dokumen lainnya",
};

export interface AttachmentUpload {
  type: AttachmentType;
  /** Nama berkas untuk tampilan HRD, mis. "sertifikat-brevet.pdf" (≤200). */
  filename: string;
  /** Base64 standar TANPA awalan "data:...;base64,". Isi asli PDF/JPG/PNG, ≤2 MB setelah didekode. */
  content_base64: string;
}

export interface EducationItem {
  level: EducationLevel;
  institution: string;
  major?: string | null;
  start_year?: number | null;
  /** null = masih menempuh. ≥ start_year, ≤ tahun ini + 6. */
  end_year?: number | null;
  /** STRING, mis. "3.45" atau "87,5". */
  score?: string | null;
}

export interface ExperienceItem {
  organization: string;
  position: string;
  employment_type: EmploymentType;
  /** ≤ bulan ini. */
  start_month: IsoMonth;
  /** null = masih bekerja. ≥ start_month, ≤ bulan ini. */
  end_month?: IsoMonth | null;
  description?: string | null;
}

export interface OrganizationItem {
  name: string;
  role: string;
  start_year?: number | null;
  end_year?: number | null;
  description?: string | null;
}

export interface TrainingItem {
  name: string;
  organizer?: string | null;
  year?: number | null;
  certificate_number?: string | null;
}

export interface SkillItem {
  /** Unik dalam satu lamaran tanpa membedakan huruf besar/kecil. */
  name: string;
  level: SkillLevel;
}

export interface LanguageItem {
  name: string;
  level: LanguageLevel;
}

export interface AchievementItem {
  title: string;
  year?: number | null;
  description?: string | null;
}

export interface ReferenceItem {
  name: string;
  relationship: string;
  organization?: string | null;
  phone: string;
}

export interface CvData {
  birth_place: string;
  domicile_city: string;
  /** 30–1000 karakter. */
  summary: string;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  /** Rupiah per bulan, bilangan bulat. */
  expected_salary?: number | null;
  /** ≥ hari ini (Asia/Jakarta). */
  available_from?: IsoDate | null;
  /** 1–10 item. */
  education: EducationItem[];
  /** 0–15 item. */
  experiences?: ExperienceItem[] | null;
  organizations?: OrganizationItem[] | null;
  trainings?: TrainingItem[] | null;
  /** 1–30 item. */
  skills: SkillItem[];
  languages?: LanguageItem[] | null;
  achievements?: AchievementItem[] | null;
  /** 0–3 item. */
  references?: ReferenceItem[] | null;
}

export interface ApplicationRequest {
  job_slug: string;
  full_name: string;
  email: string;
  phone: string;
  gender: Gender;
  /** Usia ≥15 tahun. */
  birth_date: IsoDate;
  address: string;
  willing_other_position: boolean;
  /** Wajib true. */
  consent: true;
  photo: PhotoUpload;
  /** Surat lamaran, opsional. */
  cover_letter?: CoverLetterUpload | null;
  /** Lampiran tambahan opsional, maks. 5 (sejak 1.1). */
  attachments?: AttachmentUpload[] | null;
  cv: CvData;
}

// ---------------------------------------------------------------------------
// Respons
// ---------------------------------------------------------------------------

export interface JobQualifications {
  education: string | null;
  age: string | null;
  experience: string | null;
  skills: string | null;
}

export interface JobSummary {
  slug: string;
  title: string;
  /** Nama cabang/unit, mis. "Karawang". */
  unit: string | null;
  /** Label siap tampil: "PKWT (kontrak)", "PKWTT (tetap)", atau "Magang". */
  contract_type: string;
  headcount: number;
  /** Di daftar: dipotong ±300 karakter, string kosong bila tidak ada. Di detail: teks utuh atau null. Teks biasa. */
  description: string | null;
  /** Teks biasa (baris dipisah "\n"), bukan array. */
  requirements: string | null;
  qualifications: JobQualifications | null;
  open_date: IsoDate;
  /** null = tanpa batas tanggal tutup. */
  close_date: IsoDate | null;
}

export type JobDetail = JobSummary;

/** GET /api/v1/career/jobs */
export interface JobListResponse {
  data: JobSummary[];
  meta: { page: number; per_page: number; total: number };
}

/** GET /api/v1/career/jobs/{slug} */
export interface JobDetailResponse {
  data: JobDetail;
}

export interface PublicStatus {
  code: ApplicationStatusCode;
  label: string;
}

/** 201 dari POST /api/v1/career/applications (TIDAK dibungkus "data"). */
export interface ApplicationCreatedResponse {
  /** Format "ZS-" + 8 karakter huruf besar/angka, mis. "ZS-7KQ2MXRA". */
  reference_code: string;
  status: PublicStatus;
}

/** GET /api/v1/career/applications/{code} dengan header X-Applicant-Email (TIDAK dibungkus "data"). */
export interface ApplicationStatusResponse {
  reference_code: string;
  job_title: string | null;
  status: PublicStatus;
  /** ISO 8601 dengan offset, mis. "2026-11-02T09:15:00+07:00". */
  updated_at: string | null;
}

/** 422. Key memakai notasi titik + indeks array, mis. "cv.education.0.level". */
export interface ValidationErrorResponse {
  message: string;
  errors: Record<string, string[]>;
}

/** 401, 404, 429, 5xx. */
export interface ErrorResponse {
  message: string;
}
