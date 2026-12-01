// Validasi lamaran: dipakai form (client) dan Server Action (server).
// Jangan import apa pun yang server-only atau API Node di sini.
// Cermin aturan README bagian 5 (docs/career-api). HRIS tetap penegak aturan.

import {
  EDUCATION_LEVELS,
  EMPLOYMENT_TYPES,
  GENDERS,
  LANGUAGE_LEVELS,
  LIMITS,
  PHONE_PATTERN,
  SKILL_LEVELS,
  type ApplicationRequest,
} from "@/lib/career/career-api";

/** Isian form = body lamaran tanpa berkas; `consent` masih boolean sampai divalidasi. */
export type ApplicationPayload = Omit<ApplicationRequest, "photo" | "cover_letter" | "attachments" | "consent"> & {
  consent: boolean;
};

/** Key notasi titik seperti HRIS, mis. "cv.education.0.level". */
export type FieldErrors = Record<string, string[]>;

/** Langkah form (README bagian 8). */
export const STEPS: ReadonlyArray<{ id: number; title: string }> = [
  { id: 1, title: "Data diri" },
  { id: 2, title: "Pendidikan" },
  { id: 3, title: "Pengalaman & organisasi" },
  { id: 4, title: "Keahlian, bahasa, pelatihan & prestasi" },
  { id: 5, title: "Referensi, surat lamaran & lampiran" },
  { id: 6, title: "Pas foto & persetujuan" },
  { id: 7, title: "Ringkasan" },
];

// README 7.1, apa adanya.
const STEP_BY_PREFIX: Array<[prefix: string, step: number]> = [
  ["cv.education", 2],
  ["cv.experiences", 3], ["cv.organizations", 3],
  ["cv.skills", 4], ["cv.languages", 4], ["cv.trainings", 4], ["cv.achievements", 4],
  ["cv.references", 5], ["cover_letter", 5], ["attachments", 5], ["cv.expected_salary", 5], ["cv.available_from", 5],
  ["photo", 6], ["consent", 6], ["willing_other_position", 6],
  ["job_slug", 0], // 0 = pesan umum di atas form (lowongan ditutup)
];

/** Langkah form untuk sebuah key error 422. Selain yang terdaftar, masuk langkah 1 (data diri). */
export function stepForErrorKey(key: string): number {
  const hit = STEP_BY_PREFIX.find(([p]) => key === p || key.startsWith(`${p}.`));
  return hit ? hit[1] : 1;
}

// ---------------------------------------------------------------------------
// Normalisasi
// ---------------------------------------------------------------------------

const TOP_KEYS = [
  "job_slug", "full_name", "email", "phone", "gender", "birth_date", "address", "willing_other_position", "consent",
] as const;
const CV_KEYS = [
  "birth_place", "domicile_city", "summary", "linkedin_url", "portfolio_url", "expected_salary", "available_from",
] as const;
const LIST_KEYS = {
  education: ["level", "institution", "major", "start_year", "end_year", "score"],
  experiences: ["organization", "position", "employment_type", "start_month", "end_month", "description"],
  organizations: ["name", "role", "start_year", "end_year", "description"],
  trainings: ["name", "organizer", "year", "certificate_number"],
  skills: ["name", "level"],
  languages: ["name", "level"],
  achievements: ["title", "year", "description"],
  references: ["name", "relationship", "organization", "phone"],
} as const;
type ListName = keyof typeof LIST_KEYS;

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function has(o: Obj, k: string): boolean {
  return Object.prototype.hasOwnProperty.call(o, k);
}

/** Trim string (CRLF → LF); string kosong → null (README 5: aturan umum). Nilai lain apa adanya. */
function clean(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const t = v.replace(/\r\n?/g, "\n").trim();
  return t === "" ? null : t;
}

function pick(src: unknown, keys: readonly string[]): unknown {
  if (!isObj(src)) return src;
  const out: Obj = {};
  for (const k of keys) if (has(src, k)) out[k] = clean(src[k]);
  return out;
}

/**
 * Rapikan isian sebelum divalidasi/dikirim: hanya field yang dikenal kontrak, string di-trim,
 * string kosong jadi null, email huruf kecil. Tipe lain tidak dikonversi (validasi yang menolaknya).
 */
export function normalizePayload(input: unknown): ApplicationPayload {
  const src = isObj(input) ? input : {};
  const out = pick(src, TOP_KEYS) as Obj;
  if (typeof out.email === "string") out.email = out.email.toLowerCase();

  const srcCv = isObj(src.cv) ? src.cv : {};
  const cv = pick(srcCv, CV_KEYS) as Obj;
  for (const name of Object.keys(LIST_KEYS) as ListName[]) {
    if (!has(srcCv, name)) continue;
    const v = srcCv[name];
    cv[name] = Array.isArray(v) ? v.map((item) => pick(item, LIST_KEYS[name])) : clean(v);
  }
  out.cv = cv;
  return out as unknown as ApplicationPayload;
}

/** Key error yang menunjuk field yang dikenal kontrak (untuk memetakan 422 dari HRIS). */
export function isKnownErrorKey(key: string): boolean {
  if ((TOP_KEYS as readonly string[]).includes(key) || key === "photo" || key === "cover_letter") return true;
  if (/^attachments(?:\.\d+(?:\.type)?)?$/.test(key)) return true;
  const m = /^cv\.([a-z_]+)(?:\.(\d+)(?:\.([a-z_]+))?)?$/.exec(key);
  if (!m) return false;
  const [, field, index, sub] = m;
  if (index === undefined) return (CV_KEYS as readonly string[]).includes(field) || field in LIST_KEYS;
  if (!(field in LIST_KEYS)) return false;
  return sub === undefined || (LIST_KEYS[field as ListName] as readonly string[]).includes(sub);
}

// ---------------------------------------------------------------------------
// Validasi
// ---------------------------------------------------------------------------

/**
 * Email ASCII: bagian lokal dan domain tanpa titik di awal/akhir atau titik ganda, domain minimal dua label.
 * Dipakai juga oleh cek status (app/status/actions.ts): email non-ASCII tidak bisa dikirim sebagai header.
 */
export const EMAIL_PATTERN =
  /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const URL_RE = /^https?:\/\/\S+$/;

function isRealDate(v: unknown): v is string {
  if (typeof v !== "string" || !DATE_RE.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

const rupiah = (n: number) => n.toLocaleString("id-ID");

/**
 * Validasi isian lamaran (sudah dinormalisasi). `today` = YYYY-MM-DD WIB.
 * Hasil kosong = valid. Satu pesan per key; key sama dengan key 422 HRIS.
 */
export function validateApplication(p: ApplicationPayload, today: string): FieldErrors {
  const errors: FieldErrors = {};
  const add = (key: string, msg: string) => {
    if (!errors[key]) errors[key] = [msg];
  };
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = today.slice(0, 7);

  /** Teks: wajib/opsional, panjang maksimal (dan minimal bila ada). Mengembalikan true bila terisi & valid. */
  const text = (key: string, v: unknown, label: string, max: number, required: boolean, min = 0): boolean => {
    if (v === null || v === undefined) {
      if (required) add(key, `${label} wajib diisi.`);
      return false;
    }
    let msg: string | null = null;
    if (typeof v !== "string") msg = `${label} tidak valid.`;
    // Dihitung per karakter (code point), seperti mb_strlen di HRIS.
    else if (Array.from(v).length < min) msg = `${label} minimal ${min} karakter.`;
    else if (Array.from(v).length > max) msg = `${label} maksimal ${max} karakter.`;
    if (msg) add(key, msg);
    return msg === null;
  };
  const choice = (key: string, v: unknown, label: string, options: readonly string[]) => {
    if (v === null || v === undefined) add(key, `${label} wajib dipilih.`);
    else if (typeof v !== "string" || !options.includes(v)) add(key, `Pilih ${label.toLowerCase()} yang tersedia.`);
  };
  const phone = (key: string, v: unknown, label: string) => {
    if (text(key, v, label, LIMITS.phone, true) && !PHONE_PATTERN.test(v as string))
      add(key, `${label} hanya boleh berisi angka, spasi, +, -, dan tanda kurung.`);
  };
  /** Tahun opsional: bilangan bulat minYear..max. Mengembalikan angkanya bila valid. */
  const year = (key: string, v: unknown, label: string, max: number): number | null => {
    if (v === null || v === undefined) return null;
    if (typeof v !== "number" || !Number.isInteger(v) || v < LIMITS.minYear || v > max) {
      add(key, `${label} harus antara ${LIMITS.minYear} dan ${max}.`);
      return null;
    }
    return v;
  };
  const yearRange = (prefix: string, item: Obj) => {
    const start = year(`${prefix}.start_year`, item.start_year, "Tahun mulai", thisYear);
    const end = year(`${prefix}.end_year`, item.end_year, "Tahun selesai", thisYear + 6);
    if (start !== null && end !== null && end < start)
      add(`${prefix}.end_year`, "Tahun selesai tidak boleh sebelum tahun mulai.");
  };
  const month = (key: string, v: unknown, label: string, required: boolean): string | null => {
    if (v === null || v === undefined) {
      if (required) add(key, `${label} wajib diisi.`);
      return null;
    }
    if (typeof v !== "string" || !MONTH_RE.test(v)) {
      add(key, `${label} tidak valid.`);
      return null;
    }
    if (v > thisMonth) {
      add(key, `${label} tidak boleh melewati bulan ini.`);
      return null;
    }
    return v;
  };
  const url = (key: string, v: unknown, label: string) => {
    if (text(key, v, label, LIMITS.url, false) && !URL_RE.test(v as string))
      add(key, `${label} harus diawali http:// atau https://.`);
  };
  /** Daftar: cek tipe & jumlah, lalu jalankan `each` untuk tiap item objek. */
  const list = (
    name: ListName,
    v: unknown,
    noun: string,
    limits: { min?: number; max: number },
    each: (prefix: string, item: Obj) => void,
  ) => {
    const key = `cv.${name}`;
    const min = limits.min ?? 0;
    if (v === null || v === undefined) {
      if (min > 0) add(key, `Isi minimal ${min} ${noun}.`);
      return;
    }
    if (!Array.isArray(v)) return add(key, `Data ${noun} tidak valid.`);
    if (v.length < min) return add(key, `Isi minimal ${min} ${noun}.`);
    if (v.length > limits.max) return add(key, `Maksimal ${limits.max} ${noun}.`);
    v.forEach((item, i) => {
      if (isObj(item)) each(`${key}.${i}`, item);
      else add(`${key}.${i}`, `Data ${noun} #${i + 1} tidak valid.`);
    });
  };

  const r = p as unknown as Obj;

  // --- Data pelamar ---
  text("job_slug", r.job_slug, "Lowongan", 120, true);
  text("full_name", r.full_name, "Nama lengkap", LIMITS.fullName, true);
  if (text("email", r.email, "Email", LIMITS.email, true) && !EMAIL_PATTERN.test(r.email as string))
    add("email", "Format email tidak valid, contoh: nama@contoh.id.");
  phone("phone", r.phone, "Nomor HP");
  choice("gender", r.gender, "Jenis kelamin", GENDERS);
  if (r.birth_date === null || r.birth_date === undefined) add("birth_date", "Tanggal lahir wajib diisi.");
  else if (!isRealDate(r.birth_date)) add("birth_date", "Tanggal lahir tidak valid.");
  else if (r.birth_date > `${thisYear - LIMITS.minAge}${today.slice(4)}`)
    add("birth_date", `Usia minimal ${LIMITS.minAge} tahun.`);
  text("address", r.address, "Alamat", LIMITS.address, true);
  if (typeof r.willing_other_position !== "boolean")
    add("willing_other_position", "Pilih apakah Anda bersedia dipertimbangkan untuk posisi lain.");
  if (r.consent !== true) add("consent", "Centang persetujuan pemrosesan data pribadi untuk melanjutkan.");

  // --- CV ---
  const cv = isObj(r.cv) ? r.cv : {};
  text("cv.birth_place", cv.birth_place, "Tempat lahir", LIMITS.birthPlace, true);
  text("cv.domicile_city", cv.domicile_city, "Kota domisili", LIMITS.domicileCity, true);
  text("cv.summary", cv.summary, "Ringkasan profil", LIMITS.summaryMax, true, LIMITS.summaryMin);
  url("cv.linkedin_url", cv.linkedin_url, "URL LinkedIn");
  url("cv.portfolio_url", cv.portfolio_url, "URL portofolio");
  const salary = cv.expected_salary;
  if (
    salary !== null &&
    salary !== undefined &&
    (typeof salary !== "number" || !Number.isInteger(salary) || salary < 0 || salary > LIMITS.expectedSalaryMax)
  )
    add("cv.expected_salary", `Gaji yang diharapkan harus bilangan bulat 0 sampai ${rupiah(LIMITS.expectedSalaryMax)}.`);
  const from = cv.available_from;
  if (from !== null && from !== undefined) {
    if (!isRealDate(from)) add("cv.available_from", "Tanggal siap bekerja tidak valid.");
    else if (from < today) add("cv.available_from", "Tanggal siap bekerja tidak boleh sebelum hari ini.");
  }

  const L = LIMITS;
  list("education", cv.education, "pendidikan", L.education, (k, it) => {
    choice(`${k}.level`, it.level, "Jenjang pendidikan", EDUCATION_LEVELS);
    text(`${k}.institution`, it.institution, "Nama institusi", L.education.institution, true);
    text(`${k}.major`, it.major, "Jurusan", L.education.major, false);
    yearRange(k, it);
    text(`${k}.score`, it.score, "Nilai/IPK", L.education.score, false);
  });

  list("experiences", cv.experiences, "pengalaman kerja", L.experiences, (k, it) => {
    text(`${k}.organization`, it.organization, "Nama organisasi/perusahaan", L.experiences.organization, true);
    text(`${k}.position`, it.position, "Jabatan", L.experiences.position, true);
    choice(`${k}.employment_type`, it.employment_type, "Jenis pekerjaan", EMPLOYMENT_TYPES);
    const start = month(`${k}.start_month`, it.start_month, "Bulan mulai", true);
    const end = month(`${k}.end_month`, it.end_month, "Bulan selesai", false);
    if (start !== null && end !== null && end < start)
      add(`${k}.end_month`, "Bulan selesai tidak boleh sebelum bulan mulai.");
    text(`${k}.description`, it.description, "Deskripsi", L.experiences.description, false);
  });

  list("organizations", cv.organizations, "organisasi", L.organizations, (k, it) => {
    text(`${k}.name`, it.name, "Nama organisasi", L.organizations.name, true);
    text(`${k}.role`, it.role, "Peran", L.organizations.role, true);
    yearRange(k, it);
    text(`${k}.description`, it.description, "Deskripsi", L.organizations.description, false);
  });

  list("trainings", cv.trainings, "pelatihan", L.trainings, (k, it) => {
    text(`${k}.name`, it.name, "Nama pelatihan/sertifikasi", L.trainings.name, true);
    text(`${k}.organizer`, it.organizer, "Penyelenggara", L.trainings.organizer, false);
    year(`${k}.year`, it.year, "Tahun", thisYear);
    text(`${k}.certificate_number`, it.certificate_number, "Nomor sertifikat", L.trainings.certificateNumber, false);
  });

  const seenSkills = new Set<string>();
  list("skills", cv.skills, "keahlian", L.skills, (k, it) => {
    if (text(`${k}.name`, it.name, "Nama keahlian", L.skills.name, true)) {
      const norm = (it.name as string).trim().toLowerCase();
      if (seenSkills.has(norm)) add(`${k}.name`, "Keahlian ini sudah ada di daftar.");
      seenSkills.add(norm);
    }
    choice(`${k}.level`, it.level, "Level keahlian", SKILL_LEVELS);
  });

  list("languages", cv.languages, "bahasa", L.languages, (k, it) => {
    text(`${k}.name`, it.name, "Nama bahasa", L.languages.name, true);
    choice(`${k}.level`, it.level, "Level bahasa", LANGUAGE_LEVELS);
  });

  list("achievements", cv.achievements, "prestasi", L.achievements, (k, it) => {
    text(`${k}.title`, it.title, "Nama prestasi", L.achievements.title, true);
    year(`${k}.year`, it.year, "Tahun", thisYear);
    text(`${k}.description`, it.description, "Deskripsi", L.achievements.description, false);
  });

  list("references", cv.references, "referensi", L.references, (k, it) => {
    text(`${k}.name`, it.name, "Nama referensi", L.references.name, true);
    text(`${k}.relationship`, it.relationship, "Hubungan", L.references.relationship, true);
    text(`${k}.organization`, it.organization, "Organisasi", L.references.organization, false);
    phone(`${k}.phone`, it.phone, "Nomor telepon");
  });

  return errors;
}
