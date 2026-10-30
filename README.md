This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

- **Rekrutmen (PM/BSD/01 Rev 02)**:
  - _Man Power Planning_ (FM/BSD/01/01) + _Analisis Beban Kerja_ (FM/BSD/01/04, FTE = jam/bulan ÷ 173): manajer mengajukan → Tim BSD memverifikasi (3 hari kerja) atau mengembalikan → Direktur menyetujui penuh/sebagian/menolak dengan rekomendasi (5 hari kerja). Pengaju tidak boleh memverifikasi/memutuskan rencananya sendiri. Tinjauan berkala membuat versi baru yang wajib disetujui ulang.
  - BSD menetapkan jalur per posisi: _terbuka_ (tampil di portal career) atau _rekomendasi_ (tidak diumumkan; diberi peringatan dan bisa dialihkan ke terbuka setelah 14 hari kerja tanpa kandidat lolos seleksi awal). Lowongan dari MPP tidak boleh melebihi jumlah yang disetujui.
  - Tahapan lamaran berurutan, tanpa lompatan: lamaran → seleksi awal (BSD, wajib CV) → wawancara 1 (BSD) → pilihan manajer (manajer penyeleksi lowongan) → wawancara 2 dijadwalkan (BSD) → Form Evaluasi FM/BSD/01/03 (manajer, 10 aspek skala 1–5) → terpilih → background check (BSD) → penawaran → diterima (data pegawai dibuat atau ditautkan; lowongan tutup otomatis bila kuota terpenuhi). Pemberi rekomendasi diblokir dari semua aksi atas kandidatnya.
  - Ekspor _Form Keseluruhan Data Lamaran_ FM/BSD/01/05 (CSV per tahun). Kontak, tanggal lahir, dan alamat pelamar terenkripsi; email unik per lowongan lewat blind index; berkas privat dan unduhan tercatat. Manajer penyeleksi tidak melihat kontak maupun KTP.
  - Retensi: `hris:anonymize-applicants` (bulanan, terjadwal) menganonimkan pelamar tidak diterima setelah `HRIS_APPLICANT_RETENTION_MONTHS` (bawaan 12).
  - API portal career `GET /api/v1/career/jobs`, `GET /api/v1/career/jobs/{slug}`, `POST /api/v1/career/applications` (JSON, berkas base64, wajib `consent`), `GET /api/v1/career/applications/{kode}` (header `X-Applicant-Email`). Autentikasi server-ke-server: header `X-Career-Key`, `X-Career-Timestamp`, `X-Career-Nonce`, dan `X-Career-Signature` = HMAC-SHA256(`CAREER_API_SECRET`, `"{timestamp}
{nonce}
{METHOD}
{path+query}
{sha256 body}"`). API mati bila `CAREER_API_KEY` kosong.
  - Permission: `recruitment.manage` (Tim BSD), `recruitment.plan` (pengaju MPP), `recruitment.approve_plan` (role baru _Direktur_), `recruitment.evaluate` (manajer penyeleksi).
- **Checklist & aset**: HR memulai checklist onboarding/offboarding dari template; pegawai hanya bisa mencentang butir yang ditugaskan kepadanya. Aset lembaga dicatat saat serah terima dan pengembalian.
- **Pengakhiran kerja (final settlement)**: HR menyusun draf, pemegang `separations.approve` (bawaan: Super Admin) menyetujui. Perhitungan mengikuti PP 35/2021 Ps. 40 (UP/UPMK untuk PKWTT), Ps. 15–17 (kompensasi PKWT), dan PP 36/2021 Ps. 17 (upah harian untuk sisa cuti); pengali per alasan PHK ada di [config/lifecycle.php](config/lifecycle.php) dan wajib review HR/konsultan. Persetujuan mengubah status pegawai, mengakhiri kontrak berjalan, menonaktifkan akun setelah hari terakhir, dan memulai checklist offboarding.
- **Disiplin**: catatan pembinaan dan SP1–SP3 berurutan, masing-masing berlaku 6 bulan (PP 35/2021 Ps. 52, bisa diubah di config). Pegawai bisa menyatakan telah menerima SP.
- **Surat**: template HTML sederhana dengan placeholder `{{nama}}`, `{{nomor_surat}}`, dst. (daftar lengkap di halaman Template Surat). Nomor surat otomatis per kategori per tahun mengikuti `HRIS_LETTER_NUMBER_FORMAT`; halaman cetak A4 ber-brand (Cetak / Simpan PDF dari browser). Isi surat dirender ulang dari konteks terenkripsi, bukan disimpan jadi.
- **Pengingat kontrak**: halaman kontrak yang akan berakhir, masa percobaan berakhir, dan PKWT belum dicatat ke Kemnaker; email pengingat ke HR dikirim tiap Senin lewat `hris:contract-reminders`. Pengakhiran yang disetujui diterapkan oleh `hris:terapkan-pengakhiran` (harian 00:30). Keduanya butuh `schedule:run` di cron/Task Scheduler.

Isi `HRIS_ORG_ADDRESS`, `HRIS_ORG_SIGNER_NAME`, dan `HRIS_ORG_SIGNER_TITLE` di `.env` agar surat tidak memuat placeholder. Pada instalasi yang sudah berjalan: `php artisan migrate`, lalu `php artisan db:seed --class=RolePermissionSeeder` dan `php artisan db:seed --class=LifecycleSeeder`.
| Rekrutmen — Lamaran portal dengan CV terstruktur (isi data, bukan unggah berkas; pas foto wajib): `POST /api/v1/career/applications` menerima objek `cv`, kolom `job_applicants.cv_data` terenkripsi, tampilan CV di detail pelamar, anonimisasi. Template CV PDF menyusul. Menyentuh `CareerController`, `ApplicantIntake`, `ApplicantPipeline`, `AnonymizeApplicants`, halaman detail pelamar | 🔧 sedang dikerjakan | subagent API Karir | `feat/career-cv-terstruktur` | 2026-10-30 |
| Dokumen kontrak API untuk tim portal karir (payload CV terstruktur, contoh, JSON Schema, tipe TypeScript, panduan form). Hanya `docs/career-api/` | 🔧 sedang dikerjakan | subagent Dokumen Karir | `docs/career-api-cv` | 2026-10-30 |
