# Roadmap Portal Karir (Frontend Rekrutmen)

Frontend publik untuk pelamar. Data dan proses rekrutmen tetap di HRIS; portal ini hanya mengonsumsi API portal career (lihat README bagian **Rekrutmen**).

## Batasan utama

- **API server-to-server.** Setiap request ke HRIS ditandatangani HMAC-SHA256 dengan `CAREER_API_SECRET`. Secret, key, dan base URL hanya ada di server (Server Component / Server Action / Route Handler). Tidak ada `NEXT_PUBLIC_*` untuk API.
- **Hanya 4 endpoint:**
  - `GET /api/v1/career/jobs` — daftar lowongan jalur *terbuka*
  - `GET /api/v1/career/jobs/{slug}` — detail lowongan
  - `POST /api/v1/career/applications` — kirim lamaran (JSON, berkas base64, wajib `consent`)
  - `GET /api/v1/career/applications/{kode}` + header `X-Applicant-Email` — cek status
- **Data pribadi.** Kontak, tanggal lahir, alamat, dan berkas jangan di-log, di-cache, atau disimpan di browser (localStorage/cookie).
- **Next.js 16.** Baca `node_modules/next/dist/docs/` sebelum menulis kode. `cacheComponents` aktif, jadi pakai `"use cache"` + `cacheLife`/`cacheTag` dan bungkus data dinamis dengan `<Suspense>`.
- **Asumsi (perlu dikonfirmasi ke tim HRIS):** base URL (`CAREER_API_BASE_URL`), bentuk JSON respons/error, batas ukuran berkas, dan field form lamaran. Semua bentuk data dipusatkan di `lib/career/types.ts`, dan ada mode mock (`CAREER_API_MOCK=1`) supaya UI bisa dikerjakan tanpa API hidup.

## Fase & pembagian tugas

| Fase | Workstream | Agen | Kepemilikan file | Skill |
|---|---|---|---|---|
| 1 | API layer (HMAC client, types, mock, env) | `api-agent` | `lib/career/**`, `.env.example` | karpathy-guidelines |
| 1 | Design system & layout | `ui-agent` | `app/layout.tsx`, `app/globals.css`, `components/**`, `public/**` | zs-brand-guard, ui-ux-pro-max |
| 2 | Daftar & detail lowongan | `jobs-agent` | `app/page.tsx`, `app/lowongan/page.tsx`, `app/lowongan/[slug]/page.tsx` (+ loading/error/not-found) | ui-ux-pro-max |
| 2 | Form lamaran + Server Action | `apply-agent` | `app/lowongan/[slug]/lamar/**` | ui-ux-pro-max |
| 2 | Cek status lamaran | `status-agent` | `app/status/**` | ui-ux-pro-max |
| 3 | QA: lint, build, review keamanan & kebenaran | PM + reviewer | — | code-review, security-review, run |

Agen dalam satu fase bekerja paralel di file yang tidak saling tumpang tindih. Fase 2 baru dimulai setelah Fase 1 di-merge.

## Kriteria selesai per fase

**Fase 1**
- `signRequest()` menghasilkan signature sesuai rumus README (`"{timestamp}\n{nonce}\n{METHOD}\n{path+query}\n{sha256 body}"`). Diverifikasi dengan skrip kecil yang hasilnya dibandingkan dengan `crypto` manual.
- `lib/career/*` di-guard `server-only`. Import dari Client Component gagal saat build.
- Mode mock mengembalikan data contoh untuk ke-4 endpoint.
- Layout ber-brand: header (logo, navigasi Lowongan / Cek Status), footer, komponen dasar (Button, Input, Card, Badge, Alert). `npm run lint` dan `npm run build` lolos.

**Fase 2**
- `/lowongan` menampilkan daftar dari API/mock dengan state kosong dan error.
- `/lowongan/[slug]` menampilkan detail, dan slug yang tidak ada mengarah ke `notFound()`.
- `/lowongan/[slug]/lamar`: validasi server-side, CV wajib, centang `consent` wajib, batas ukuran berkas, pesan error per field, dan halaman sukses yang menampilkan kode lamaran.
- `/status`: input kode + email, tampil tahapan lamaran. Email tidak muncul di URL.
- Semua halaman responsif dan aksesibel (label, fokus, kontras).

**Fase 3**
- `npm run lint` dan `npm run build` bersih.
- Tidak ada secret di bundle client (grep `.next/static` untuk `CAREER_API`).
- Alur end-to-end di mode mock: lihat lowongan, lamar, dapat kode, cek status.

## Di luar cakupan

Dashboard internal (MPP, seleksi, evaluasi, BSD/Direktur) tetap di HRIS. Tidak ada akun/login pelamar.

## Fase 4: Kontrak resmi API karir (CV terstruktur)

Sumber kebenaran: `docs/career-api/` (README, `career-api.ts`, JSON Schema, contoh). Bagian 10 README memetakan semua tebakan lama ke kontrak resmi; bagian 11 adalah daftar uji terima.

### Antarmuka bersama (wajib dipatuhi semua agen Fase 4)

**`lib/career/career-api.ts`**: salinan verbatim `docs/career-api/career-api.ts`. Semua tipe & label (JobSummary, JobDetail, ApplicationRequest, CvData, ApplicationCreatedResponse, ApplicationStatusResponse, ApplicationStatusCode, LIMITS, *_LABELS, PHONE_PATTERN) diimpor dari sini. `lib/career/types.ts` lama dihapus.

**`lib/career/client.ts`** (server-only) mengekspor:
- `getJobs(): Promise<JobSummary[]>`: semua lowongan (ikuti paginasi, `per_page=50`), `"use cache"`.
- `getJob(slug: string): Promise<JobDetail | null>`: `null` untuk 404 / slug tidak valid, `"use cache"`.
- `submitApplication(req: ApplicationRequest): Promise<ApplicationCreatedResponse>`: tanpa retry.
- `getApplicationStatus(code: string, email: string): Promise<ApplicationStatusResponse | null>`: `null` untuk 404.
- `isValidSlug(slug: string): boolean`
- `class CareerApiError { status: number; fieldErrors: Record<string, string[]> | null; retryAfter: number | null }`. `fieldErrors` memakai key titik apa adanya dari HRIS (`cv.education.0.level`). Status `0` = koneksi putus/timeout setelah request mungkin terkirim (hasil POST tidak pasti).

**`app/lowongan/[slug]/lamar/validation.ts`** (tanpa `server-only`, dipakai klien & server) mengekspor:
- `type ApplicationPayload = Omit<ApplicationRequest, "photo" | "cover_letter" | "consent"> & { consent: boolean }`
- `type FieldErrors = Record<string, string[]>` (key titik seperti HRIS)
- `validateApplication(p: ApplicationPayload, today: string /* YYYY-MM-DD WIB */): FieldErrors`: cermin aturan README bagian 5 & `LIMITS`
- `stepForErrorKey(key: string): number`: persis README 7.1
- `STEPS`: daftar 7 langkah (README bagian 8) dengan judul

**Server Action** `submitApplicationAction(prev: ApplyState, formData: FormData): Promise<ApplyState>` di `actions.ts`. FormData berisi:
- `payload`: JSON string `ApplicationPayload`
- `photo`: File (JPG/PNG, sudah dikompres klien, ≤ `LIMITS.photoMaxBytes`)
- `cover_letter`: File PDF opsional (boleh tidak ada / ukuran 0)

**`ApplyState`** (di `shared.ts`):
```ts
type ApplyState =
  | { status: "idle" }
  | { status: "error"; fieldErrors: FieldErrors; formError: string | null }
  | { status: "success"; referenceCode: string; statusLabel: string };
```
`formError` dipakai untuk: lowongan ditutup (422 `job_slug`), 429, 5xx/gangguan, dan hasil tidak pasti (status 0). Email: pesan netral.

**Keputusan PM**
- Isian form hanya di state React. Tidak memakai `sessionStorage`. Beri peringatan `beforeunload` bila ada isian.
- Pas foto dikompres di browser (canvas → JPEG ≤ 1 MB). Format yang tidak bisa dibaca browser (HEIC dll.) diberi pesan jelas.
- Tautan kebijakan privasi: konstanta `PRIVACY_POLICY_URL` di `shared.ts`. URL resmi menunggu konfirmasi; sementara `null` = teks tanpa tautan.

### Pembagian tugas Fase 4

| Agen | Kepemilikan file |
|---|---|
| api-agent | `lib/career/**`, `.env.example` |
| jobs-agent | `app/page.tsx`, `app/lowongan/page.tsx`, `app/lowongan/[slug]/page.tsx` (+ loading/not-found/error), `components/jobs/**` |
| status-agent | `app/status/**` |
| apply-server-agent | `app/lowongan/[slug]/lamar/{actions.ts,shared.ts,validation.ts}` |
| apply-ui-agent | `app/lowongan/[slug]/lamar/{page.tsx,apply-form.tsx}` + komponen baru di `app/lowongan/[slug]/lamar/_components/**` |

### Status Fase 4 (30 Okt 2026)

Selesai dan teruji di mode mock: E2E browser 10/10 kasus (desktop & 390 px), review independen tanpa temuan kritis, 2 temuan high (data form hilang saat kirim gagal / Ringkasan crash) sudah diperbaiki. Belum teruji ke HRIS asli karena belum ada lowongan terbuka.

**Sebelum peluncuran:**
- `PRIVACY_POLICY_URL` di `app/lowongan/[slug]/lamar/shared.ts` wajib diisi (README kontrak bagian 9).
- Uji terima README kontrak bagian 11 terhadap HRIS dengan lowongan uji dari BSD (kirim lamaran minimal & lengkap, 422, status).
- Rate limiting di proxy/hosting: jatah HRIS dipakai bersama (GET 60/menit, POST 20/menit per IP portal).
- Jam server portal tersinkron NTP (toleransi signature 300 detik).

## Status (30 Okt 2026)

Fase 1–3 selesai di branch `feat/portal-karir`. Lint, type check, dan build lolos. Tes E2E di browser (mode mock, 1280 px & 390 px) lolos. Review keamanan tidak menemukan masalah kritis, dan semua temuan medium/low di bawah ini sudah diperbaiki kecuali yang tercantum.

**Tindak lanjut:**
- Terhubung ke HRIS asli (30 Okt 2026): `GET /jobs` membalas 200, signature HMAC diterima, bentuk `{ data: [], meta: { page, per_page: 10, total } }`. Saat dicek belum ada lowongan terbuka, jadi field per lowongan, detail, kirim lamaran, dan cek status belum terverifikasi terhadap API asli.
- Paginasi: `GET /jobs` memakai `meta.page/per_page` (10). `getJobs()` baru membaca halaman pertama; perlu ditangani bila lowongan terbuka bisa lebih dari 10.
- Konfirmasi ke tim HRIS: error 422, format timestamp/nonce, nama tahapan, format `closesAt`, batas ukuran berkas, dan bentuk `coverLetter` (sekarang dikirim sebagai `surat-lamaran.txt` base64). Lihat `lib/career/types.ts`.
- Rate limiting untuk form lamaran dan cek status, sebaiknya di reverse proxy/hosting.
- Build produksi butuh env API yang valid dan HRIS yang bisa dihubungi, karena `/` dan `/lowongan` di-prerender. Untuk uji lokal pakai `CAREER_API_MOCK=1 CAREER_API_ALLOW_MOCK_IN_PROD=1`.
- Persetujuan tim brand: warna tambahan #5A741D, #B54E00, merah error #b91c1c, abu teks sekunder #6f6b6b (kontras AA), logo Sahabat Berbagi di header, dan baris teks di atas footer.
- Diterima apa adanya: slug yang tidak ada memberi HTTP 200 (UI not-found + noindex), dan cek "lowongan tutup" bisa telat sampai 1 menit karena cache.
- `app/favicon.ico` masih bawaan Next.js.
