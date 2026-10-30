import "server-only";

import { randomInt } from "node:crypto";

import type {
  ApplicationCreatedResponse,
  ApplicationRequest,
  ApplicationStatusResponse,
  JobDetail,
  JobSummary,
} from "./career-api";
import { APPLICATION_STATUS_LABELS, EDUCATION_LEVELS } from "./career-api";
import { CareerApiError } from "./errors";

// Data contoh untuk CAREER_API_MOCK=1, mengikuti bentuk kontrak docs/career-api/README.md.
// Bukan data asli; disimpan di memori proses dan hilang saat server restart.
//
// Data uji:
// - Cek status (email pelamar@contoh.id): ZS-7KQ2MXRA = in_process, ZS-4HNW8TDE = not_selected.
// - Kirim lamaran dengan email sudah.melamar@contoh.id → 422 pada `email` (sudah pernah melamar).
// - job_slug yang tidak ada di daftar → 422 pada `job_slug` (lowongan ditutup).

const JOBS: JobDetail[] = [
  {
    slug: "staf-fundraising-ritel-karawang",
    title: "Staf Fundraising Ritel",
    unit: "Karawang",
    contract_type: "PKWT (kontrak)",
    headcount: 2,
    description:
      "Menghimpun zakat, infaq, dan sedekah dari donatur ritel melalui layanan jemput zakat, gerai, dan kanal digital.\nBekerja bersama tim layanan donatur untuk menjaga kepercayaan muzakki.",
    requirements:
      "Minimal SMA/SMK sederajat, diutamakan D3/S1\nKomunikatif dan senang bertemu orang baru\nMemiliki SIM C dan kendaraan pribadi",
    qualifications: {
      education: "SMA/SMK sederajat",
      age: "Maksimal 30 tahun",
      experience: null,
      skills: "Komunikasi, negosiasi",
    },
    open_date: "2026-10-01",
    close_date: "2026-11-30",
  },
  {
    slug: "officer-program-pemberdayaan-pangandaran",
    title: "Officer Program Pemberdayaan Ekonomi",
    unit: "Pangandaran",
    contract_type: "PKWTT (tetap)",
    headcount: 1,
    description:
      "Mendampingi mustahik penerima program pemberdayaan ekonomi (UMKM, peternakan, pertanian) dari assessment hingga monitoring dan evaluasi.",
    requirements:
      "S1 semua jurusan, diutamakan ekonomi, agribisnis, atau kesejahteraan sosial\nPengalaman community development minimal 1 tahun\nBersedia sering berkunjung ke desa binaan",
    qualifications: {
      education: "S1 semua jurusan",
      age: "Maksimal 35 tahun",
      experience: "Minimal 1 tahun community development",
      skills: "Assessment, monitoring dan evaluasi",
    },
    open_date: "2026-10-10",
    close_date: "2026-11-15",
  },
  {
    slug: "staf-keuangan-bandung",
    title: "Staf Keuangan dan Akuntansi Amil",
    unit: "Bandung",
    contract_type: "PKWTT (tetap)",
    headcount: 1,
    description:
      "Mengelola pencatatan dan pelaporan keuangan lembaga sesuai PSAK 109 tentang akuntansi zakat, infaq, dan sedekah.",
    requirements:
      "S1 Akuntansi\nMemahami PSAK 109, diutamakan berpengalaman di lembaga amil zakat\nTeliti dan mahir spreadsheet",
    qualifications: null,
    open_date: "2026-10-05",
    close_date: null,
  },
  {
    slug: "magang-konten-kreatif",
    title: "Magang Konten Kreatif",
    unit: null,
    contract_type: "Magang",
    headcount: 3,
    description:
      "Program magang 6 bulan untuk membuat konten kampanye program zakat dan kisah penerima manfaat di media sosial.",
    requirements:
      "Mahasiswa tingkat akhir atau lulusan baru\nMenguasai Canva atau Adobe dan editing video dasar\nMelampirkan tautan portofolio",
    qualifications: {
      education: "D3/S1 desain, komunikasi, atau sejenis",
      age: null,
      experience: null,
      skills: "Desain grafis, editing video",
    },
    open_date: "2026-10-20",
    close_date: "2026-11-20",
  },
];

/** Alfabet kode lamaran HRIS: huruf besar/angka tanpa 0 O 1 I L. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const DUPLICATE_EMAIL = "sudah.melamar@contoh.id";

type StoredApplication = { email: string; jobSlug: string; status: ApplicationStatusResponse };

const applications = new Map<string, StoredApplication>([
  [
    "ZS-7KQ2MXRA",
    {
      email: "pelamar@contoh.id",
      jobSlug: "staf-fundraising-ritel-karawang",
      status: {
        reference_code: "ZS-7KQ2MXRA",
        job_title: "Staf Fundraising Ritel",
        status: { code: "in_process", label: APPLICATION_STATUS_LABELS.in_process },
        updated_at: "2026-10-12T14:00:00+07:00",
      },
    },
  ],
  [
    "ZS-4HNW8TDE",
    {
      email: "pelamar@contoh.id",
      jobSlug: "staf-keuangan-bandung",
      status: {
        reference_code: "ZS-4HNW8TDE",
        job_title: "Staf Keuangan dan Akuntansi Amil",
        status: { code: "not_selected", label: APPLICATION_STATUS_LABELS.not_selected },
        updated_at: "2026-10-09T16:30:00+07:00",
      },
    },
  ],
]);

function newReferenceCode(): string {
  let code: string;
  do {
    code = "ZS-" + Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
  } while (applications.has(code));
  return code;
}

export async function mockGetJobs(): Promise<JobSummary[]> {
  // Seperti HRIS: di daftar, description dipotong ±300 karakter dan "" bila kosong.
  return JOBS.map((job) => ({ ...job, description: (job.description ?? "").slice(0, 300) }));
}

export async function mockGetJob(slug: string): Promise<JobDetail | null> {
  return JOBS.find((job) => job.slug === slug) ?? null;
}

/** Validasi sebagian kecil aturan HRIS supaya pemetaan error 422 (key titik) di UI bisa diuji. */
export async function mockSubmitApplication(req: ApplicationRequest): Promise<ApplicationCreatedResponse> {
  const job = JOBS.find((j) => j.slug === req.job_slug);
  const email = (req.email ?? "").trim().toLowerCase();
  const errors: Record<string, string[]> = {};

  if (!job) errors.job_slug = ["Lowongan tidak ditemukan atau sudah ditutup."];
  const alreadyApplied = [...applications.values()].some((a) => a.email === email && a.jobSlug === req.job_slug);
  if (email === DUPLICATE_EMAIL || alreadyApplied) {
    errors.email = ["Email ini sudah dipakai untuk melamar lowongan ini."];
  }
  if (req.consent !== true) errors.consent = ["Persetujuan pemrosesan data pribadi wajib dicentang."];
  if (!req.photo?.content_base64) errors.photo = ["Pas foto wajib diunggah."];

  const education = req.cv?.education ?? [];
  if (education.length === 0) errors["cv.education"] = ["Riwayat pendidikan wajib diisi minimal 1."];
  education.forEach((item, i) => {
    if (!(EDUCATION_LEVELS as readonly string[]).includes(item?.level)) {
      errors[`cv.education.${i}.level`] = [`Jenjang pendidikan #${i + 1} harus salah satu dari: ${EDUCATION_LEVELS.join(", ")}.`];
    }
  });

  if (Object.keys(errors).length > 0 || !job) {
    throw new CareerApiError(422, "Data yang dikirim belum valid. Periksa kembali isian Anda.", errors);
  }

  const reference_code = newReferenceCode();
  const status = { code: "received" as const, label: APPLICATION_STATUS_LABELS.received };
  applications.set(reference_code, {
    email,
    jobSlug: job.slug,
    status: { reference_code, job_title: job.title, status, updated_at: null },
  });
  return { reference_code, status };
}

/** Kode tidak peka huruf besar/kecil, email dicocokkan dalam huruf kecil. Tidak cocok → null (seperti 404). */
export async function mockGetApplicationStatus(code: string, email: string): Promise<ApplicationStatusResponse | null> {
  const stored = applications.get(code.trim().toUpperCase());
  if (!stored || stored.email !== email.trim().toLowerCase()) return null;
  return stored.status;
}
