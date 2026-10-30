import "server-only";

import { CareerApiError } from "./errors";
import type {
  ApplicationInput,
  ApplicationResult,
  ApplicationStatus,
  FieldErrors,
  JobDetail,
  JobListItem,
} from "./types";

// Data contoh untuk CAREER_API_MOCK=1. Bukan data asli; disimpan di memori proses
// dan hilang saat server restart.

const JOBS: JobDetail[] = [
  {
    slug: "staf-fundraising-ritel",
    title: "Staf Fundraising Ritel",
    department: "Fundraising",
    location: "Karawang",
    employmentType: "kontrak",
    publishedAt: "2026-10-01",
    closesAt: "2026-11-30",
    quota: 2,
    description:
      "Menghimpun zakat, infaq, dan sedekah dari donatur ritel melalui layanan jemput zakat, gerai, dan kanal digital.\n\nBekerja bersama tim layanan donatur untuk menjaga kepercayaan muzakki.",
    responsibilities: [
      "Melayani dan mengedukasi muzakki tentang zakat maal, zakat profesi, dan infaq",
      "Mencapai target penghimpunan bulanan",
      "Mencatat transaksi donasi dengan tertib di sistem",
    ],
    requirements: [
      "Minimal SMA/SMK sederajat, diutamakan D3/S1",
      "Komunikatif dan senang bertemu orang baru",
      "Memiliki SIM C dan kendaraan pribadi",
    ],
  },
  {
    slug: "officer-program-pemberdayaan",
    title: "Officer Program Pemberdayaan Ekonomi",
    department: "Pendayagunaan",
    location: "Pangandaran",
    employmentType: "tetap",
    publishedAt: "2026-10-10",
    closesAt: "2026-11-15",
    quota: 1,
    description:
      "Mendampingi mustahik penerima program pemberdayaan ekonomi (UMKM, peternakan, pertanian) dari assessment hingga monitoring dan evaluasi.",
    responsibilities: [
      "Melakukan assessment calon penerima manfaat",
      "Menyusun rencana pendampingan dan laporan monev bulanan",
      "Membangun jejaring dengan pemerintah desa dan mitra lokal",
    ],
    requirements: [
      "S1 semua jurusan, diutamakan ekonomi, agribisnis, atau kesejahteraan sosial",
      "Pengalaman community development minimal 1 tahun",
      "Bersedia ditempatkan dan sering berkunjung ke desa binaan",
    ],
  },
  {
    slug: "staf-keuangan-amil",
    title: "Staf Keuangan dan Akuntansi Amil",
    department: "Keuangan",
    location: "Bandung",
    employmentType: "tetap",
    publishedAt: "2026-10-05",
    closesAt: null,
    quota: 1,
    description:
      "Mengelola pencatatan dan pelaporan keuangan lembaga sesuai PSAK 109 tentang akuntansi zakat, infaq, dan sedekah.",
    responsibilities: [
      "Menyusun jurnal dan rekonsiliasi bank harian",
      "Menyiapkan laporan keuangan bulanan sesuai PSAK 109",
      "Mendukung proses audit eksternal dan audit syariah",
    ],
    requirements: [
      "S1 Akuntansi",
      "Memahami PSAK 109, diutamakan berpengalaman di lembaga amil zakat",
      "Teliti dan mahir spreadsheet",
    ],
  },
  {
    slug: "magang-konten-kreatif",
    title: "Magang Konten Kreatif",
    department: "Komunikasi",
    location: "Karawang (hybrid)",
    employmentType: "magang",
    publishedAt: "2026-10-20",
    closesAt: "2026-11-20",
    quota: 3,
    description:
      "Program magang 6 bulan untuk membuat konten kampanye program zakat dan kisah penerima manfaat di media sosial.",
    responsibilities: [
      "Membuat desain feed, story, dan video pendek",
      "Meliput kegiatan penyaluran bersama tim program",
    ],
    requirements: [
      "Mahasiswa tingkat akhir atau lulusan baru",
      "Menguasai Canva atau Adobe dan editing video dasar",
      "Melampirkan portofolio",
    ],
  },
];

function toListItem(job: JobDetail): JobListItem {
  return {
    slug: job.slug,
    title: job.title,
    department: job.department,
    location: job.location,
    employmentType: job.employmentType,
    publishedAt: job.publishedAt,
    closesAt: job.closesAt,
  };
}

type StoredApplication = { email: string; status: ApplicationStatus };

const applications = new Map<string, StoredApplication>([
  [
    "LMR-2026-0001",
    {
      email: "pelamar@contoh.id",
      status: {
        kode: "LMR-2026-0001",
        jobTitle: "Staf Fundraising Ritel",
        stage: "wawancara_1",
        rejectedAtStage: null,
        submittedAt: "2026-10-03T09:15:00+07:00",
        updatedAt: "2026-10-12T14:00:00+07:00",
      },
    },
  ],
  [
    "LMR-2026-0002",
    {
      email: "pelamar@contoh.id",
      status: {
        kode: "LMR-2026-0002",
        jobTitle: "Staf Keuangan dan Akuntansi Amil",
        stage: "ditolak",
        rejectedAtStage: "seleksi_awal",
        submittedAt: "2026-10-06T10:00:00+07:00",
        updatedAt: "2026-10-09T16:30:00+07:00",
      },
    },
  ],
]);

let nextNumber = applications.size + 1;

export async function mockGetJobs(): Promise<JobListItem[]> {
  return JOBS.map(toListItem);
}

export async function mockGetJob(slug: string): Promise<JobDetail | null> {
  return JOBS.find((job) => job.slug === slug) ?? null;
}

export async function mockSubmitApplication(input: ApplicationInput): Promise<ApplicationResult> {
  const job = JOBS.find((j) => j.slug === input.jobSlug);
  const errors: FieldErrors = {};
  if (!job) errors.jobSlug = ["Lowongan tidak ditemukan atau sudah ditutup."];
  if (input.consent !== true) errors.consent = ["Persetujuan pemrosesan data wajib dicentang."];
  if (!input.cv?.contentBase64) errors.cv = ["CV wajib diunggah."];
  if (Object.keys(errors).length > 0 || !job) {
    throw new CareerApiError(422, "Data lamaran belum lengkap.", errors);
  }

  const kode = `LMR-2026-${String(nextNumber++).padStart(4, "0")}`;
  const now = new Date().toISOString();
  applications.set(kode, {
    email: input.email.trim().toLowerCase(),
    status: {
      kode,
      jobTitle: job.title,
      stage: "lamaran",
      rejectedAtStage: null,
      submittedAt: now,
      updatedAt: now,
    },
  });
  return { kode, submittedAt: now };
}

/** Contoh: kode "LMR-2026-0001" + email "pelamar@contoh.id". Kode/email salah → null. */
export async function mockGetApplicationStatus(kode: string, email: string): Promise<ApplicationStatus | null> {
  const stored = applications.get(kode.trim().toUpperCase());
  if (!stored || stored.email !== email.trim().toLowerCase()) return null;
  return stored.status;
}
