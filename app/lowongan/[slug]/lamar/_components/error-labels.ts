// Nama field yang mudah dibaca untuk key error, dipakai di ringkasan error per langkah.
// Pesan 422 dari server sengaja umum ("Data pada kolom ini tidak valid."), jadi ringkasan perlu
// menyebut field dan nomor barisnya sendiri.

const FIELD_LABELS: Record<string, string> = {
  job_slug: "Lowongan",
  full_name: "Nama lengkap",
  email: "Email",
  phone: "No. HP",
  gender: "Jenis kelamin",
  birth_date: "Tanggal lahir",
  address: "Alamat",
  willing_other_position: "Bersedia di posisi lain",
  consent: "Persetujuan data pribadi",
  photo: "Pas foto",
  cover_letter: "Surat lamaran",
  "cv.birth_place": "Tempat lahir",
  "cv.domicile_city": "Kota domisili",
  "cv.summary": "Ringkasan profil",
  "cv.linkedin_url": "Profil LinkedIn",
  "cv.portfolio_url": "Portofolio",
  "cv.expected_salary": "Gaji yang diharapkan",
  "cv.available_from": "Siap bekerja mulai",
};

const LIST_LABELS: Record<string, string> = {
  education: "Pendidikan",
  experiences: "Pengalaman",
  organizations: "Organisasi",
  trainings: "Pelatihan",
  skills: "Keahlian",
  languages: "Bahasa",
  achievements: "Prestasi",
  references: "Referensi",
};

const ITEM_LABELS: Record<string, string> = {
  institution: "Nama sekolah / kampus",
  major: "Jurusan",
  start_year: "Tahun mulai",
  end_year: "Tahun selesai",
  score: "IPK / nilai",
  organization: "Perusahaan / instansi",
  position: "Jabatan",
  employment_type: "Jenis pekerjaan",
  start_month: "Bulan mulai",
  end_month: "Bulan selesai",
  description: "Uraian",
  name: "Nama",
  role: "Peran",
  organizer: "Penyelenggara",
  year: "Tahun",
  certificate_number: "Nomor sertifikat",
  title: "Nama prestasi",
  relationship: "Hubungan",
  phone: "No. HP",
};

/** "cv.education.0.level" -> "Pendidikan #1, Jenjang"; key tak dikenal -> null. */
export function labelForErrorKey(key: string): string | null {
  if (FIELD_LABELS[key]) return FIELD_LABELS[key];
  const att = /^attachments(?:\.(\d+)(\.type)?)?$/.exec(key);
  if (att) return att[1] === undefined ? "Lampiran" : `Lampiran #${Number(att[1]) + 1}${att[2] ? ", Jenis dokumen" : ""}`;
  const m = /^cv\.([a-z_]+)(?:\.(\d+)(?:\.([a-z_]+))?)?$/.exec(key);
  if (!m || !LIST_LABELS[m[1]]) return null;
  const [, list, index, field] = m;
  if (index === undefined) return LIST_LABELS[list];
  const row = `${LIST_LABELS[list]} #${Number(index) + 1}`;
  if (!field) return row;
  const fieldLabel = field === "level" ? (list === "education" ? "Jenjang" : "Tingkat") : ITEM_LABELS[field];
  return fieldLabel ? `${row}, ${fieldLabel}` : row;
}
