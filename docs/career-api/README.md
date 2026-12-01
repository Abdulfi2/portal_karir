# API Karir HRIS v1: kontrak untuk portal karir

**Versi kontrak 1.1 (1 Desember 2026):** menambah lampiran tambahan opsional `attachments` (CV berkas, sertifikat, transkrip nilai, dokumen lain). Perubahannya tambahan saja: body versi 1.0 tetap diterima tanpa diubah. Lihat 1 dan 5.5.

Dokumen ini adalah kontrak resmi antara HRIS LAZ Zakat Sukses dan portal karir (`career.zakatsukses.org`, Next.js). Isinya menggantikan semua tipe berlabel "ASUMSI" di portal (`lib/career/types.ts`, `lib/career/signature.ts`, `app/lowongan/[slug]/lamar/*`).

Berkas di folder ini:

| Berkas | Isi |
|---|---|
| `README.md` | Panduan ini |
| `career-api.ts` | Tipe TypeScript request/respons/error + peta label enum. Siap disalin ke portal |
| `contoh-klien.ts` | Fungsi tanda tangan dan pemanggil API untuk Server Action Next.js |
| `lamaran.schema.json` | JSON Schema (draft 2020-12) body lamaran |
| `contoh-lamaran.json` | Body lamaran lengkap yang valid |
| `contoh-lamaran-minimal.json` | Body yang hanya berisi field wajib (lulusan baru tanpa pengalaman) |

## 1. Apa yang berubah

**Versi 1.1 (1 Desember 2026)**

- Pelamar boleh melampirkan **dokumen pendukung** lewat field opsional `attachments`: maksimal 5 berkas, masing-masing PDF/JPG/PNG ≤ 2 MB, dengan jenis `cv`, `sertifikat`, `transkrip`, atau `lainnya` (5.5).
- CV terstruktur di objek `cv` tetap wajib. Berkas CV hanya pelengkap, bukan pengganti.
- KTP tetap **tidak** diminta lewat portal (data pribadi sensitif). HRD memintanya saat wawancara atau penawaran.
- Batas total body naik: semua berkas satu lamaran ≤ 5 MB setelah didekode, jadi body JSON ±7 MB (5.6). Sesuaikan batas ukuran di portal.

**Versi 1.0**

- CV diisi lewat form di portal dan dikirim sebagai data terstruktur dalam objek `cv`. HRIS akan menyusunnya ke template CV lembaga (template menyusul).
- Unggahan utama: **pas foto yang wajib** (`photo`, JPG/PNG) dan **surat lamaran yang opsional** (`cover_letter`, PDF). Sejak 1.1 ditambah lampiran opsional (`attachments`).
- Pelatihan dan sertifikat diisi sebagai daftar data (`cv.trainings`). KTP diminta HRD saat wawancara atau penawaran, di luar portal.
- Field `documents` dihapus. Endpoint tetap `POST /api/v1/career/applications` (v1). Tidak ada masa transisi karena belum ada lamaran produksi lewat portal.
- Endpoint lowongan dan status tidak berubah. Yang berubah hanya body lamaran.

## 2. Sebelum mulai

| Hal | Nilai |
|---|---|
| Basis URL produksi | `https://hris.appzs.my.id/api/v1/career/` |
| Format | JSON UTF-8, nama field `snake_case` |
| Autentikasi | HMAC-SHA256 per request (bagian 3) |
| Kredensial | `CAREER_API_KEY` dan `CAREER_API_SECRET`, dibuat admin HRIS dan diserahkan lewat kanal aman (bukan email atau chat grup) |
| Zona waktu aturan tanggal | Asia/Jakarta (WIB) |

Variabel lingkungan di server portal (bukan `NEXT_PUBLIC_*`):

```bash
CAREER_API_BASE_URL=https://hris.appzs.my.id
CAREER_API_KEY=...
CAREER_API_SECRET=...
```

`CAREER_API_BASE_URL` ditulis tanpa `/api` dan tanpa garis miring di akhir. Path lengkap (`/api/v1/career/...`) ditambahkan di kode, dan path itulah yang ikut ditandatangani.

## 3. Autentikasi dan tanda tangan

Setiap request wajib membawa empat header:

| Header | Isi |
|---|---|
| `X-Career-Key` | Nilai `CAREER_API_KEY` |
| `X-Career-Timestamp` | Waktu Unix dalam detik (bukan milidetik), mis. `1793318400` |
| `X-Career-Nonce` | String acak baru untuk setiap request: 16-64 karakter, hanya `A-Z a-z 0-9 _ -`. Contoh aman: `randomBytes(16).toString("hex")` (32 karakter) |
| `X-Career-Signature` | Hex HMAC-SHA256 dengan kunci `CAREER_API_SECRET` atas payload kanonik di bawah |

Payload kanonik adalah lima baris yang digabung dengan `\n` (LF, tanpa `\n` di akhir):

```text
{timestamp}
{nonce}
{METHOD}
{path+query}
{sha256 hex dari body}
```

- `METHOD` ditulis huruf besar: `GET` atau `POST`.
- `path+query` adalah path persis seperti yang dikirim, termasuk query string, tanpa skema dan host. Contoh: `/api/v1/career/jobs?unit=Karawang&page=1`. Urutan dan encoding parameter harus sama dengan URL yang benar-benar dikirim, jadi tanda tangani `url.pathname + url.search` dari objek `URL` yang sama dengan yang dipakai `fetch`.
- Hash body dihitung dari string body yang dikirim, byte demi byte. Panggil `JSON.stringify` sekali, lalu pakai string yang sama untuk hash dan untuk `fetch`. Untuk GET, body adalah string kosong, dan hash-nya selalu `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`.
- Hasil HMAC berupa hex huruf kecil (keluaran bawaan `digest("hex")`).

HRIS menolak request bila:

- key salah, timestamp bukan angka, atau format nonce salah;
- selisih timestamp dengan jam server HRIS lebih dari 300 detik, ke depan maupun ke belakang;
- tanda tangan tidak cocok;
- nonce pernah dipakai dalam 10 menit terakhir. Nonce dicatat begitu tanda tangan dinyatakan sah, jadi nonce dari request yang dijawab 422 pun sudah hangus.

### Contoh langkah demi langkah

Nilai di bawah dihitung dengan skrip, lalu dicocokkan dengan rumus PHP yang sama persis dengan middleware HRIS. Kredensialnya hanya contoh, jangan dipakai di mana pun.

```text
key       = portal-karir-contoh
secret    = rahasia-contoh-jangan-dipakai-di-produksi
timestamp = 1793318400        (2026-10-30 00:00:00 UTC = 07:00 WIB)
```

**GET daftar lowongan**

1. Request: `GET https://hris.appzs.my.id/api/v1/career/jobs?unit=Karawang&page=1`, body kosong.
2. Nonce: `Zq3vH8kPa2LxN7cT`
3. Hash body (string kosong): `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`
4. Payload kanonik:

   ```text
   1793318400
   Zq3vH8kPa2LxN7cT
   GET
   /api/v1/career/jobs?unit=Karawang&page=1
   e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
   ```

5. `X-Career-Signature`: `6fcbc58967ff2ad2108551e616054fa6898f603459b7a29041d188e499dacc1e`

**POST dengan body**

1. Request: `POST https://hris.appzs.my.id/api/v1/career/applications`
2. Body persis (tanpa spasi, tanpa baris baru): `{"job_slug":"staf-keuangan-karawang"}`
3. Nonce: `nB4w-Ke9_Tr2Lm6QxY`
4. Hash body: `85385f28c514f3a51c09094b172d1006578ac8e9d27c4f7b70da4a058261dbcb`
5. Payload kanonik:

   ```text
   1793318400
   nB4w-Ke9_Tr2Lm6QxY
   POST
   /api/v1/career/applications
   85385f28c514f3a51c09094b172d1006578ac8e9d27c4f7b70da4a058261dbcb
   ```

6. `X-Career-Signature`: `9c8104c584484e3f6c7a905b6db6b4fe9649353094f53d5550d21bb80973bcba`

(Body contoh ini hanya untuk menguji tanda tangan. Kalau benar-benar dikirim, HRIS menjawab 422 karena field wajibnya belum lengkap.)

Untuk menguji implementasi Anda, panggil `signRequest` dari `contoh-klien.ts` (atau fungsi Anda sendiri) dengan `timestamp` dan `nonce` di atas. Hasilnya harus sama persis dengan kedua nilai tersebut.

### Penyebab tanda tangan gagal yang paling sering

| Gejala | Penyebab |
|---|---|
| 401 "Timestamp kedaluwarsa; periksa jam server portal." | Jam server portal melenceng lebih dari 5 menit, atau timestamp dikirim dalam milidetik |
| 401 "Tanda tangan tidak valid." hanya pada POST | Body di-serialisasi dua kali (hash dari string yang berbeda dengan yang dikirim) |
| 401 "Tanda tangan tidak valid." hanya pada request ber-query | Yang ditandatangani path tanpa query, atau query disusun ulang setelah ditandatangani |
| 401 "Request ganda." | Nonce dipakai ulang, biasanya karena request diulang tanpa ditandatangani ulang |
| 404 di semua endpoint, termasuk `/jobs` | API dimatikan di HRIS (key/secret belum diatur). Hubungi admin HRIS |

## 4. Endpoint

Semua endpoint wajib membawa header tanda tangan. Kirim juga `Accept: application/json`, dan `Content-Type: application/json` untuk POST.

### 4.1 `GET /api/v1/career/jobs`: daftar lowongan

Menampilkan lowongan yang sedang tayang di jalur terbuka, diurutkan dari tanggal buka terbaru.

| Query | Tipe | Keterangan |
|---|---|---|
| `unit` | string ≤100, opsional | Nama atau kode cabang, mis. `Karawang` atau `KRW` |
| `q` | string ≤100, opsional | Cari di judul lowongan |
| `page` | integer ≥1, opsional | Bawaan 1 |
| `per_page` | integer 1-50, opsional | Bawaan 10 |

Respons `200`:

```json
{
  "data": [
    {
      "slug": "staf-keuangan-karawang",
      "title": "Staf Keuangan",
      "unit": "Karawang",
      "contract_type": "PKWT (kontrak)",
      "headcount": 1,
      "description": "Mengelola pencatatan penerimaan dan penyaluran dana ZIS cabang Karawang ...",
      "requirements": "Pendidikan minimal S1 Akuntansi\nMemahami PSAK 109",
      "qualifications": {
        "education": "S1 Akuntansi",
        "age": "Maksimal 30 tahun",
        "experience": "Minimal 1 tahun di bidang keuangan",
        "skills": "Microsoft Excel, laporan keuangan"
      },
      "open_date": "2026-10-01",
      "close_date": "2026-11-30"
    }
  ],
  "meta": { "page": 1, "per_page": 10, "total": 1 }
}
```

Catatan field:

- `unit` adalah nama cabang dan bisa `null`.
- `contract_type` adalah label siap tampil, bukan kode: `PKWT (kontrak)`, `PKWTT (tetap)`, atau `Magang`.
- Di daftar, `description` dipotong sekitar 300 karakter (string kosong bila lowongan tidak punya deskripsi). Teks utuh ada di endpoint detail.
- `description` dan `requirements` berupa teks biasa, baris dipisah `\n`. Bukan HTML dan bukan array. Escape seperti biasa saat ditampilkan; React melakukannya otomatis kalau Anda tidak memakai `dangerouslySetInnerHTML`.
- `qualifications` bernilai `null` bila lowongan tidak terhubung ke rencana kebutuhan SDM, dan setiap isinya juga bisa `null`.
- `close_date` bernilai `null` bila lowongan tidak punya tanggal tutup.
- Untuk menampilkan semua lowongan, ikuti `meta.total` dan minta halaman berikutnya, atau pakai `per_page=50`.

### 4.2 `GET /api/v1/career/jobs/{slug}`: detail lowongan

Bentuknya sama dengan satu item daftar, dibungkus `data`, dengan `description` utuh (bisa `null`).

```json
{ "data": { "slug": "staf-keuangan-karawang", "title": "Staf Keuangan", "...": "..." } }
```

`404` bila slug tidak ada, lowongan sudah ditutup, atau lowongan bukan jalur terbuka.

### 4.3 `POST /api/v1/career/applications`: kirim lamaran

Body: bagian 5. Contoh lengkap ada di `contoh-lamaran.json`.

Respons `201` (tidak dibungkus `data`):

```json
{
  "reference_code": "ZS-7KQ2MXRA",
  "status": { "code": "received", "label": "Lamaran diterima, menunggu seleksi berkas" }
}
```

`reference_code` terdiri dari `ZS-` dan 8 karakter huruf besar/angka, tanpa `0 O 1 I L` supaya tidak tertukar saat diketik ulang. Tampilkan kode ini kepada pelamar dan minta mereka menyimpannya. Portal tidak perlu menyimpannya.

### 4.4 `GET /api/v1/career/applications/{code}`: cek status lamaran

Email pelamar dikirim lewat header `X-Applicant-Email`, bukan query string, supaya tidak tercatat di log URL. Header ini tidak ikut ditandatangani.

```http
GET /api/v1/career/applications/ZS-7KQ2MXRA
X-Applicant-Email: siti.aminah@example.com
```

Respons `200` (tidak dibungkus `data`):

```json
{
  "reference_code": "ZS-7KQ2MXRA",
  "job_title": "Staf Keuangan",
  "status": { "code": "in_process", "label": "Dalam proses seleksi" },
  "updated_at": "2026-11-02T09:15:00+07:00"
}
```

- Kode tidak peka huruf besar/kecil. Email dicocokkan dalam huruf kecil.
- `updated_at` adalah waktu terakhir tahap seleksi berubah (ISO 8601 dengan offset) dan bisa `null`.
- `404` bila kode dan email tidak cocok, atau data pelamar sudah dianonimkan sesuai masa retensi. Tampilkan pesan yang sama untuk kedua kasus.

Nilai `status.code`:

| `code` | `label` dari server |
|---|---|
| `received` | Lamaran diterima, menunggu seleksi berkas |
| `in_process` | Dalam proses seleksi |
| `offer` | Penawaran kerja |
| `hired` | Diterima |
| `not_selected` | Belum lolos seleksi |

Tahapan internal (wawancara, pilihan manajer, background check, dan seterusnya) serta catatan seleksi sengaja tidak dikirim ke portal.

## 5. Body lamaran

```json
{
  "job_slug": "staf-keuangan-karawang",
  "full_name": "Siti Aminah",
  "email": "siti.aminah@example.com",
  "phone": "081234567890",
  "gender": "F",
  "birth_date": "1998-04-12",
  "address": "Jl. Tuparev No. 12, Karawang Barat, Kab. Karawang",
  "willing_other_position": true,
  "consent": true,
  "photo": { "filename": "pas-foto.jpg", "content_base64": "/9j/4AAQSkZJRgABAQ..." },
  "cover_letter": { "filename": "surat-lamaran.pdf", "content_base64": "JVBERi0xLjQK..." },
  "cv": {
    "birth_place": "Karawang",
    "domicile_city": "Karawang",
    "summary": "Lulusan akuntansi dengan pengalaman 3 tahun ...",
    "linkedin_url": "https://www.linkedin.com/in/siti-aminah-contoh",
    "portfolio_url": null,
    "expected_salary": 5000000,
    "available_from": "2027-01-04",
    "education":     [{ "level": "S1", "institution": "Universitas Singaperbangsa Karawang", "major": "Akuntansi", "start_year": 2016, "end_year": 2020, "score": "3.45" }],
    "experiences":   [{ "organization": "Yayasan Peduli Umat Karawang", "position": "Staf Keuangan", "employment_type": "kontrak", "start_month": "2021-02", "end_month": null, "description": "..." }],
    "organizations": [{ "name": "BEM Fakultas Ekonomi", "role": "Bendahara", "start_year": 2018, "end_year": 2019, "description": null }],
    "trainings":     [{ "name": "Brevet Pajak A & B", "organizer": "Ikatan Akuntan Indonesia", "year": 2021, "certificate_number": "123/BRV/2021" }],
    "skills":        [{ "name": "Microsoft Excel", "level": "mahir" }],
    "languages":     [{ "name": "Bahasa Inggris", "level": "menengah" }],
    "achievements":  [{ "title": "Juara 2 Lomba Akuntansi Tingkat Provinsi", "year": 2019, "description": null }],
    "references":    [{ "name": "Budi Santoso", "relationship": "Atasan langsung", "organization": "Yayasan Peduli Umat Karawang", "phone": "081298765432" }]
  }
}
```

Aturan umum:

- HRIS adalah penegak aturan. Validasi di portal hanya cermin supaya pelamar cepat tahu kesalahannya.
- String di-trim. String kosong (`""` atau hanya spasi) dianggap `null`, jadi field wajib yang dikirim kosong akan ditolak.
- Field opsional boleh tidak dikirim, dikirim `null`, atau (untuk daftar) dikirim `[]`.
- Field di luar daftar ini diabaikan dan tidak disimpan. `lamaran.schema.json` sengaja menolaknya supaya salah ketik nama field ketahuan saat pengujian.
- Pengecualian: objek berkas `photo` dan `cover_letter` hanya boleh berisi `filename` dan `content_base64`. Key lain (mis. `mimeType` atau `size`) membuat lamaran ditolak 422 pada key `photo`/`cover_letter`.
- Pesan 422 menyebut nomor baris yang salah, mis. "Jenjang pendidikan #1 harus salah satu dari: ...". Nomornya dimulai dari 1, sedangkan indeks di key (`cv.education.0.level`) dimulai dari 0.
- Semua teks disimpan apa adanya sebagai teks biasa, lalu di-escape HRIS saat ditampilkan. Jangan kirim HTML atau Markdown. Baris baru (`\n`) boleh.
- Angka dikirim sebagai angka JSON (`5000000`, `2020`), kecuali `score` yang berupa string.
- Tanggal ditulis `YYYY-MM-DD`, bulan `YYYY-MM`. "Hari ini", "bulan ini", dan "tahun ini" dihitung dalam WIB.

### 5.1 Data pelamar (tingkat atas)

| Field | Wajib | Tipe | Aturan | Contoh |
|---|---|---|---|---|
| `job_slug` | ya | string | ≤120. Lowongan harus sedang tayang di jalur terbuka | `staf-keuangan-karawang` |
| `full_name` | ya | string | ≤150 | `Siti Aminah` |
| `email` | ya | string | Format email, ≤150. Satu email hanya sekali per lowongan | `siti@example.com` |
| `phone` | ya | string | ≤30, hanya angka, spasi, `+`, `-`, `(`, `)` | `081234567890` |
| `gender` | ya | string | `M` atau `F` | `F` |
| `birth_date` | ya | string | `YYYY-MM-DD`, usia minimal 15 tahun | `1998-04-12` |
| `address` | ya | string | ≤500 | `Jl. Tuparev No. 12, ...` |
| `willing_other_position` | ya | boolean | Bersedia dipertimbangkan untuk posisi lain | `true` |
| `consent` | ya | boolean | Harus `true` (persetujuan pemrosesan data pribadi, UU 27/2022) | `true` |
| `photo` | ya | objek | Pas foto JPG/PNG. Lihat 5.3 | |
| `cover_letter` | tidak | objek | Surat lamaran PDF. Lihat 5.4 | |
| `attachments` | tidak | array | Lampiran tambahan, maks. 5. Lihat 5.5 | |
| `cv` | ya | objek | Lihat 5.2 | |

### 5.2 Objek `cv`

| Field | Wajib | Tipe | Aturan | Contoh |
|---|---|---|---|---|
| `cv.birth_place` | ya | string | ≤100 | `Karawang` |
| `cv.domicile_city` | ya | string | ≤100, kota domisili saat ini | `Karawang` |
| `cv.summary` | ya | string | 30-1000 karakter | `Lulusan akuntansi ...` |
| `cv.linkedin_url` | tidak | string | URL `http`/`https`, ≤200 | `https://www.linkedin.com/in/...` |
| `cv.portfolio_url` | tidak | string | URL `http`/`https`, ≤200 | `https://contoh.id/portofolio` |
| `cv.expected_salary` | tidak | integer | Rupiah per bulan, 0-1.000.000.000, tanpa titik | `5000000` |
| `cv.available_from` | tidak | string | `YYYY-MM-DD`, tidak boleh sebelum hari ini | `2027-01-04` |
| `cv.education` | ya | array | 1-10 item | |
| `cv.experiences` | tidak | array | 0-15 item. Boleh kosong untuk lulusan baru | |
| `cv.organizations` | tidak | array | 0-10 item | |
| `cv.trainings` | tidak | array | 0-20 item | |
| `cv.skills` | ya | array | 1-30 item | |
| `cv.languages` | tidak | array | 0-10 item | |
| `cv.achievements` | tidak | array | 0-10 item | |
| `cv.references` | tidak | array | 0-3 item | |

**`cv.education[]`**

| Field | Wajib | Tipe | Aturan | Contoh |
|---|---|---|---|---|
| `level` | ya | string | Enum jenjang (bagian 6) | `S1` |
| `institution` | ya | string | ≤150 | `Universitas Singaperbangsa Karawang` |
| `major` | tidak | string | ≤150 | `Akuntansi` |
| `start_year` | tidak | integer | 1950 sampai tahun ini | `2016` |
| `end_year` | tidak | integer | `null` = masih menempuh. ≥ `start_year`, paling lambat tahun ini + 6 | `2020` |
| `score` | tidak | string | ≤10. IPK atau nilai, tidak dihitung server | `"3.45"`, `"87,5"` |

**`cv.experiences[]`**

| Field | Wajib | Tipe | Aturan | Contoh |
|---|---|---|---|---|
| `organization` | ya | string | ≤150 | `Yayasan Peduli Umat Karawang` |
| `position` | ya | string | ≤100 | `Staf Keuangan` |
| `employment_type` | ya | string | Enum jenis pekerjaan (bagian 6) | `kontrak` |
| `start_month` | ya | string | `YYYY-MM`, paling lambat bulan ini | `2021-02` |
| `end_month` | tidak | string | `null` = masih bekerja. `YYYY-MM`, ≥ `start_month`, paling lambat bulan ini | `2023-06` |
| `description` | tidak | string | ≤1000 | `Menyusun laporan ...` |

**`cv.organizations[]`**

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `name` | ya | string | ≤150 |
| `role` | ya | string | ≤100 |
| `start_year` | tidak | integer | Sama dengan pendidikan |
| `end_year` | tidak | integer | Sama dengan pendidikan (≥ `start_year`) |
| `description` | tidak | string | ≤500 |

**`cv.trainings[]`** (pelatihan dan sertifikasi)

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `name` | ya | string | ≤150 |
| `organizer` | tidak | string | ≤150 |
| `year` | tidak | integer | 1950 sampai tahun ini |
| `certificate_number` | tidak | string | ≤100 |

**`cv.skills[]`**

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `name` | ya | string | ≤60. Tidak boleh dobel dalam satu lamaran; `Excel` dan `excel` dianggap sama |
| `level` | ya | string | `dasar`, `menengah`, `mahir` |

**`cv.languages[]`**

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `name` | ya | string | ≤50 |
| `level` | ya | string | `dasar`, `menengah`, `mahir`, `penutur_asli` |

**`cv.achievements[]`**

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `title` | ya | string | ≤150 |
| `year` | tidak | integer | Tahun |
| `description` | tidak | string | ≤500 |

**`cv.references[]`**

| Field | Wajib | Tipe | Aturan |
|---|---|---|---|
| `name` | ya | string | ≤150 |
| `relationship` | ya | string | ≤100, mis. `Atasan langsung`, `Dosen pembimbing` |
| `organization` | tidak | string | ≤150 |
| `phone` | ya | string | Aturan sama dengan `phone` pelamar |

Referensi adalah data pihak ketiga. Di form, beri tahu pelamar bahwa HRD mungkin menghubungi nomor tersebut, dan minta mereka meminta izin orangnya lebih dulu.

### 5.3 Pas foto (`photo`)

| Field | Wajib | Aturan |
|---|---|---|
| `photo.filename` | ya | Nama berkas, ≤200, mis. `pas-foto.jpg`. Hanya untuk tampilan |
| `photo.content_base64` | ya | Base64 standar tanpa awalan `data:image/jpeg;base64,` |

- Jenis berkas dibaca HRIS dari isi berkas, bukan dari nama atau ekstensinya. Hanya JPG dan PNG yang diterima. HEIC (bawaan iPhone), WebP, dan PDF ditolak.
- Ukuran maksimal 1 MB (1024 KB) setelah didekode, atau sekitar 1.398.104 karakter base64. Angka ini bisa diubah admin HRIS lewat `CAREER_API_PHOTO_MAX_KB`.
- Disarankan rasio 3:4, minimal 300×400 px. Dimensi tidak divalidasi.

**Kompres foto di browser sebelum dikirim.** Foto kamera ponsel biasanya 3-8 MB dan sering berformat HEIC. Ubah ke JPEG 600×800 di sisi klien, lalu kirim hasilnya ke Server Action. Ukurannya biasanya 80-200 KB. Contoh untuk komponen client:

```ts
/** Potong tengah ke 3:4, perkecil ke 600x800, simpan sebagai JPEG. Berjalan di browser. */
export async function compressPhoto(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file); // orientasi EXIF diikuti di browser modern
  const ratio = 3 / 4;
  let sw = bitmap.width;
  let sh = bitmap.height;
  if (sw / sh > ratio) sw = Math.round(sh * ratio); else sh = Math.round(sw / ratio);
  const sx = Math.round((bitmap.width - sw) / 2);
  const sy = Math.round((bitmap.height - sh) / 2);

  const canvas = document.createElement("canvas");
  canvas.width = Math.min(600, sw);
  canvas.height = Math.round(canvas.width / ratio);
  canvas.getContext("2d")!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Gagal memproses foto."))), "image/jpeg", 0.85),
  );
  return new File([blob], "pas-foto.jpg", { type: "image/jpeg" });
}
```

Bila browser tidak bisa membuka berkasnya (mis. HEIC di Chrome desktop), `createImageBitmap` akan gagal. Tangkap error itu dan minta pelamar memilih foto JPG atau PNG. Di server, periksa ulang jenis dan ukurannya sebelum mengirim (`photoFromFile` di `contoh-klien.ts`), karena data dari browser tidak bisa dipercaya.

### 5.4 Surat lamaran (`cover_letter`, opsional)

| Field | Wajib | Aturan |
|---|---|---|
| `cover_letter` | tidak | Tidak dikirim atau `null` bila pelamar tidak mengunggah |
| `cover_letter.filename` | ya, bila `cover_letter` dikirim | Nama berkas, ≤200, mis. `surat-lamaran.pdf`. Hanya untuk tampilan |
| `cover_letter.content_base64` | ya, bila `cover_letter` dikirim | Base64 standar tanpa awalan `data:application/pdf;base64,` |

- Isi berkas harus PDF. Sama seperti foto, jenisnya dibaca dari isi berkas. Berkas Word (`.docx`) atau gambar ditolak dengan pesan "Surat lamaran harus berupa PDF." pada key `cover_letter`.
- Ukuran maksimal 1 MB (1024 KB) setelah didekode, atau sekitar 1.398.104 karakter base64. Angka ini bisa diubah admin HRIS lewat `CAREER_API_DOCUMENT_MAX_KB`. Bila lebih, pesannya "Ukuran berkas maksimal {n} KB.".
- HRD mengunduh surat lamaran sebagai berkas dari HRIS. Isinya tidak dibaca menjadi teks.

### 5.5 Lampiran tambahan (`attachments`, opsional, sejak 1.1)

Dokumen pendukung yang diminta unit kerja tertentu, mis. sertifikat keahlian, transkrip nilai, atau CV dalam bentuk berkas.

```json
"attachments": [
  { "type": "transkrip", "filename": "transkrip-s1.pdf", "content_base64": "JVBERi0xLjQK..." },
  { "type": "sertifikat", "filename": "sertifikat-brevet.jpg", "content_base64": "/9j/4AAQ..." }
]
```

| Field | Wajib | Aturan |
|---|---|---|
| `attachments` | tidak | Array, maksimal 5 item (`CAREER_API_ATTACHMENT_MAX_COUNT`). Tidak dikirim, `null`, atau `[]` bila tidak ada lampiran |
| `attachments[].type` | ya | Salah satu dari `cv`, `sertifikat`, `transkrip`, `lainnya` (6) |
| `attachments[].filename` | ya | Nama berkas, ≤200. Ditampilkan ke HRD, jadi sebaiknya deskriptif, mis. `sertifikat-brevet-ab.pdf` |
| `attachments[].content_base64` | ya | Base64 standar tanpa awalan `data:...;base64,` |

- Setiap item **hanya boleh** berisi tiga key di atas. Key lain (mis. `size`, `mimeType`) membuat lamaran ditolak 422 pada key `attachments.{i}`.
- Isi berkas harus **PDF, JPG, atau PNG**, dibaca dari isinya, bukan dari nama. Word, HEIC, WebP, dan ZIP ditolak.
- Ukuran maksimal per berkas **2 MB** (2048 KB) setelah didekode (`CAREER_API_ATTACHMENT_MAX_KB`), sekitar 2.796.204 karakter base64.
- Jenis yang sama boleh lebih dari sekali, mis. tiga sertifikat.
- `ktp` sengaja tidak diterima. KTP diminta HRD di luar portal.
- Pesan error memakai nomor urut mulai 1, sedangkan key memakai indeks mulai 0. Contoh: key `attachments.1`, pesan "Lampiran #2 harus berupa PDF, JPG, atau PNG.". Kesalahan pada daftarnya (lebih dari 5 berkas, atau total terlalu besar) memakai key `attachments`.
- Lowongan belum punya pengaturan "lampiran wajib". Bila unit kerja mensyaratkan dokumen tertentu, tulis di `requirements` lowongan, lalu portal menampilkannya di langkah unggah. HRD memeriksa kelengkapannya saat seleksi berkas.

### 5.6 Batas total body

Base64 memperbesar berkas sekitar 4/3 kali. HRIS menolak lamaran bila jumlah **semua berkas** (foto + surat lamaran + lampiran) lebih dari **5 MB** setelah didekode (`CAREER_API_TOTAL_MAX_KB`, bawaan 5120), dengan pesan "Ukuran semua berkas lamaran maksimal 5120 KB." pada key `attachments`.

| Isi | Ukuran asli | Dalam body (base64) |
|---|---|---|
| Foto setelah dikompres (600×800 JPEG) | ±150 KB | ±200 KB |
| Foto pada batas maksimal | 1 MB | ±1,37 MB |
| Surat lamaran pada batas maksimal | 1 MB | ±1,37 MB |
| Semua berkas pada batas total | 5 MB | ±6,8 MB |
| Data CV (teks) | | biasanya < 50 KB |
| Total terburuk | | ±7 MB |

Portal menjaga body ≤ 7 MB. Caranya:

- selalu kompres foto di browser (5.3), dan sarankan pelamar menyimpan PDF dengan opsi ukuran kecil;
- tampilkan total ukuran terhadap batas 5 MB saat pelamar memilih lampiran, dan tolak berkas yang melebihi batas di portal sendiri, sebelum API dipanggil;
- sebelum mengirim, hitung `Buffer.byteLength(body)` di Server Action. Bila lebih dari 7 MB, kembalikan pesan ke form tanpa memanggil API.

Naikkan `bodySizeLimit` Server Action di portal (`next.config.ts`) dari `3mb` menjadi `6mb` agar foto, surat lamaran, dan lampiran (total 5 MB) muat dalam bentuk multipart dari browser.

## 6. Nilai enum dan label dropdown

Nilai di kolom kiri dikirim ke API, label di kolom kanan ditampilkan ke pelamar. Peta yang sama tersedia di `career-api.ts`.

**Jenis kelamin (`gender`)**

| Nilai | Label |
|---|---|
| `M` | Laki-laki |
| `F` | Perempuan |

**Jenjang pendidikan (`cv.education[].level`)**

| Nilai | Label |
|---|---|
| `SD` | SD / MI |
| `SMP` | SMP / MTs |
| `SMA` | SMA |
| `SMK` | SMK |
| `MA` | MA (Madrasah Aliyah) |
| `D1` | Diploma 1 (D1) |
| `D2` | Diploma 2 (D2) |
| `D3` | Diploma 3 (D3) |
| `D4` | Diploma 4 / Sarjana Terapan (D4) |
| `S1` | Sarjana (S1) |
| `S2` | Magister (S2) |
| `S3` | Doktor (S3) |

**Jenis pekerjaan (`cv.experiences[].employment_type`)**

| Nilai | Label |
|---|---|
| `tetap` | Karyawan tetap |
| `kontrak` | Kontrak |
| `magang` | Magang |
| `paruh_waktu` | Paruh waktu |
| `lepas` | Pekerja lepas / freelance |
| `relawan` | Relawan |

**Level keahlian (`cv.skills[].level`)**

| Nilai | Label |
|---|---|
| `dasar` | Dasar |
| `menengah` | Menengah |
| `mahir` | Mahir |

**Level bahasa (`cv.languages[].level`)**

| Nilai | Label |
|---|---|
| `dasar` | Dasar |
| `menengah` | Menengah |
| `mahir` | Mahir / fasih |
| `penutur_asli` | Penutur asli |

**`attachments[].type`** (sejak 1.1)

| Nilai | Label |
|---|---|
| `cv` | CV (berkas) |
| `sertifikat` | Sertifikat |
| `transkrip` | Transkrip nilai |
| `lainnya` | Dokumen lainnya |

## 7. Penanganan error

| Status | Arti | Yang dilakukan portal |
|---|---|---|
| `201` | Lamaran tersimpan | Tampilkan `reference_code` |
| `401` | Tanda tangan, key, timestamp, atau nonce ditolak. Body: `{"message": "..."}` | Catat kejadiannya (tanpa data pelamar), periksa konfigurasi dan jam server. Ke pelamar tampilkan pesan umum "sedang ada gangguan" |
| `403` | Saat ini tidak dipakai HRIS (semua penolakan autentikasi dijawab 401) | Perlakukan sama dengan 401 |
| `404` | Lowongan atau lamaran tidak ditemukan, atau API dimatikan | Detail lowongan: halaman "tidak ditemukan". Status: "kode atau email tidak cocok" |
| `422` | Validasi gagal | Lihat 7.1 |
| `429` | Batas laju terlampaui | Lihat 7.3 |
| `5xx` / jaringan | Gangguan server | Pesan umum, pelamar boleh mencoba lagi. Isian form jangan dihapus |

Lowongan yang sudah ditutup saat lamaran dikirim tidak menghasilkan 404, melainkan 422 pada key `job_slug`.

### 7.1 Error 422 dan pemetaannya ke form

Formatnya mengikuti Laravel. Key memakai notasi titik dengan indeks array yang dimulai dari 0:

```json
{
  "message": "Jenjang pendidikan tidak valid. (dan 2 kesalahan lainnya)",
  "errors": {
    "cv.education.0.level": ["..."],
    "cv.experiences.1.end_month": ["..."],
    "photo": ["..."]
  }
}
```

- Jangan mengurai `message`. Pakai `errors`.
- Pesan memakai Bahasa Indonesia dengan nama atribut yang mudah dibaca. Meski begitu, pemetaan ke field form selalu berdasarkan key, bukan teks pesan.
- Error pada `email` bisa berarti email itu sudah dipakai melamar lowongan yang sama. Tampilkan kalimat netral seperti yang dilakukan portal sekarang, supaya portal tidak bisa dipakai untuk mengecek apakah seseorang pernah melamar.
- Error berkas selalu memakai key `photo` dan `cover_letter` persis, tanpa sub-key. Untuk lampiran, key-nya `attachments.{i}` (berkas ke-i) atau `attachments.{i}.type` (jenis), dan `attachments` untuk jumlah atau total ukuran.

Cara termudah: susun state form dengan path yang sama dengan body JSON, sehingga key error langsung menunjuk field (`cv.education.0.level` → baris pendidikan pertama, kolom jenjang). Langkah form ditentukan dari awalan key:

```ts
const STEP_BY_PREFIX: Array<[prefix: string, step: number]> = [
  ["cv.education", 2],
  ["cv.experiences", 3], ["cv.organizations", 3],
  ["cv.skills", 4], ["cv.languages", 4], ["cv.trainings", 4], ["cv.achievements", 4],
  ["cv.references", 5], ["cover_letter", 5], ["cv.expected_salary", 5], ["cv.available_from", 5],
  ["photo", 6], ["attachments", 6], ["consent", 6], ["willing_other_position", 6],
  ["job_slug", 0], // 0 = pesan umum di atas form (lowongan ditutup)
];

/** Langkah form untuk sebuah key error 422. Selain yang terdaftar, masuk langkah 1 (data diri). */
export function stepForErrorKey(key: string): number {
  const hit = STEP_BY_PREFIX.find(([p]) => key === p || key.startsWith(`${p}.`));
  return hit ? hit[1] : 1;
}
```

Saat 422 diterima, buka langkah paling awal yang punya error, tandai field-nya, dan arahkan fokus ke field pertama yang salah.

### 7.2 Mengulang request

- **Setiap percobaan adalah request baru**: buat timestamp dan nonce baru, lalu tandatangani ulang. Mengirim ulang header lama selalu ditolak ("Request ganda." atau timestamp kedaluwarsa).
- GET boleh diulang otomatis (mis. satu kali, setelah jeda 1-2 detik) bila terjadi gangguan jaringan atau 5xx.
- **POST lamaran jangan diulang otomatis.** Bila koneksi putus setelah request terkirim, lamaran mungkin sudah tersimpan, dan percobaan kedua akan ditolak 422 pada `email`. Tampilkan pesan bahwa status belum pasti, dan sarankan pelamar mengecek email atau menghubungi BSD sebelum mengirim ulang.

### 7.3 Batas laju (throttle)

- Endpoint GET (`/jobs`, `/jobs/{slug}`, `/applications/{code}`): 60 request per menit.
- `POST /applications`: 20 request per menit.
- Kedua jatah memakai penghitung terpisah, jadi GET tidak mengurangi jatah POST.
- Penghitungnya berdasarkan alamat IP pengirim. Karena semua request datang dari server portal, jatah ini dipakai bersama oleh seluruh pengunjung portal.
- Akibatnya, cache respons lowongan di portal (mis. `"use cache"` dengan `cacheLife("minutes")` seperti sekarang). Jangan memanggil `/jobs` setiap kali halaman dibuka.
- Respons `429` membawa header `Retry-After` (detik). Tampilkan "terlalu banyak permintaan, coba lagi sebentar lagi" tanpa menghapus isian form.

## 8. Saran alur form bertahap

Form CV cukup panjang. Pecah menjadi beberapa langkah, simpan isian sementara di browser saja (state React, atau `sessionStorage` bila perlu bertahan saat halaman dimuat ulang), validasi tiap langkah sebelum lanjut, dan kirim satu kali di akhir.

| Langkah | Isi | Field |
|---|---|---|
| 1. Data diri | Identitas, kontak, ringkasan profil | `full_name`, `email`, `phone`, `gender`, `birth_date`, `cv.birth_place`, `address`, `cv.domicile_city`, `cv.summary`, `cv.linkedin_url`, `cv.portfolio_url` |
| 2. Pendidikan | Minimal satu baris | `cv.education[]` |
| 3. Pengalaman & organisasi | Boleh dilewati lulusan baru (sediakan tombol "Belum punya pengalaman kerja") | `cv.experiences[]`, `cv.organizations[]` |
| 4. Keahlian, bahasa, pelatihan, prestasi | Keahlian minimal satu | `cv.skills[]`, `cv.languages[]`, `cv.trainings[]`, `cv.achievements[]` |
| 5. Referensi + unggah surat lamaran (opsional) | Semua opsional. Unggahan surat lamaran hanya PDF, ≤1 MB (5.4) | `cv.references[]`, `cover_letter`, `cv.expected_salary`, `cv.available_from` |
| 6. Pas foto, lampiran & persetujuan | Unggah, pratinjau, dan kompres foto. Lampiran opsional (5.5). Centang persetujuan | `photo`, `attachments`, `willing_other_position`, `consent` |
| 7. Ringkasan | Tampilkan seluruh isian per bagian dengan tombol "Ubah". Tombol kirim hanya di sini | |

Tips form:

- Untuk daftar (pendidikan, pengalaman, dan seterusnya), pakai baris yang bisa ditambah dan dihapus. Batasi jumlah baris sesuai batas di bagian 5, jadi tombol "Tambah" nonaktif saat batas tercapai.
- Pengalaman: sediakan centang "Masih bekerja di sini" yang mengosongkan `end_month` (kirim `null`). Hal yang sama berlaku untuk "Masih menempuh pendidikan" pada `end_year`.
- Input bulan: `<input type="month">` menghasilkan `YYYY-MM` langsung, tetapi tampilannya berbeda-beda di tiap browser. Dua dropdown (bulan dan tahun) lebih konsisten di ponsel.
- Gaji yang diharapkan: tampilkan dengan pemisah ribuan, tetapi kirim sebagai integer tanpa titik.
- `score`: kirim sebagai string apa adanya (`"3.45"` atau `"87,5"`). Jangan diubah menjadi angka.
- Keahlian: cegah nama dobel di klien dengan membandingkan huruf kecil yang sudah di-trim.
- Tampilkan sisa karakter untuk `cv.summary` (30-1000).
- Surat lamaran: pakai `<input type="file" accept="application/pdf">`, tampilkan nama dan ukuran berkas yang dipilih, dan sediakan tombol untuk menghapus pilihan.
- Lampiran: tiap baris berisi pilihan jenis (dropdown di 6) dan `<input type="file" accept="application/pdf,image/jpeg,image/png">`. Tombol "Tambah lampiran" nonaktif setelah 5 berkas, dan tampilkan total ukuran terhadap batas 5 MB.

## 9. Keamanan dan privasi

- **Secret hanya ada di server.** Tanda tangan dibuat di Server Action atau Route Handler. Secret jangan pernah masuk ke komponen client, variabel `NEXT_PUBLIC_*`, bundel JavaScript, atau repositori git. Tambahkan `import "server-only";` di modul klien API.
- **Data pelamar tidak disimpan di portal.** Jangan simpan body lamaran, foto, surat lamaran, lampiran, atau respons status ke database, berkas, cache, atau layanan pihak ketiga (analitik, Sentry, dan sejenisnya). Jangan `console.log` body, header, atau isi field. Saat mencatat error, cukup status HTTP dan nama endpoint.
- **Jangan cache** respons POST dan status (`cache: "no-store"`). Yang boleh di-cache hanya data lowongan.
- **Jam server portal harus sinkron dengan NTP.** Selisih lebih dari 5 menit membuat semua request ditolak.
- **Hanya HTTPS**, dan jangan mengikuti redirect (`redirect: "error"`) supaya header bertanda tangan dan email pelamar tidak terkirim ke host lain.
- Bila secret diduga bocor, minta admin HRIS membuat pasangan key/secret baru, lalu ganti di server portal.
- Persetujuan (`consent`) harus berupa centang yang dipilih sendiri oleh pelamar, tidak dicentang dari awal, dan disertai tautan ke kebijakan privasi.

## 10. Tebakan lama di portal → kontrak resmi

Daftar ini disusun dari kode portal per 2026-10-30 (`lib/career/types.ts`, `client.ts`, `signature.ts`, `app/lowongan/[slug]/lamar/actions.ts` dan `shared.ts`).

**Umum**

| Tebakan lama | Kontrak resmi |
|---|---|
| Nama field camelCase (`jobSlug`, `fullName`, `birthDate`, ...) | snake_case (`job_slug`, `full_name`, `birth_date`, ...) |
| Semua respons sukses dibungkus `{ data: ... }` (`client.ts` mengambil `json.data`) | Hanya `GET /jobs` dan `GET /jobs/{slug}` yang dibungkus `data`. POST lamaran dan cek status tidak dibungkus |
| 401/403 untuk autentikasi | HRIS hanya mengirim 401 |

**Lowongan (`JobListItem`, `JobDetail`)**

| Tebakan lama | Kontrak resmi |
|---|---|
| `{ data: JobListItem[] }` tanpa paginasi; portal hanya mengambil halaman pertama | `{ data: [...], meta: { page, per_page, total } }`; bawaan 10 per halaman, maksimal 50 |
| `department`, `location` | Tidak ada. Pakai `unit` (nama cabang, bisa `null`) |
| `employmentType`: `tetap \| kontrak \| magang \| relawan` | `contract_type`: label siap tampil `PKWT (kontrak)`, `PKWTT (tetap)`, `Magang` |
| `closesAt` | `close_date` (`YYYY-MM-DD` atau `null`) |
| `publishedAt` | `open_date` (`YYYY-MM-DD`) |
| `quota` | `headcount` |
| `responsibilities: string[]` | Tidak ada |
| `requirements: string[]` | `requirements: string \| null`, teks biasa dengan baris dipisah `\n` |
| `description` utuh di daftar | Di daftar dipotong ±300 karakter; utuh di detail (bisa `null`) |
| (tidak ada) | `qualifications`: `{ education, age, experience, skills }` atau `null` |

**Lamaran (`ApplicationInput`)**

| Tebakan lama | Kontrak resmi |
|---|---|
| `cv: ApplicationFile` (PDF base64, ≤2 MB) | `cv`: objek data terstruktur (bagian 5.2). Tidak ada unggahan CV |
| `coverLetter`: teks dari textarea, dikirim sebagai berkas `.txt` base64 | `cover_letter` (tingkat atas, opsional): unggahan PDF `{ filename, content_base64 }`, ≤1 MB. Textarea surat lamaran diganti input berkas. Berkas `.txt` ditolak |
| `ApplicationFile { filename, mimeType, contentBase64 }` | `photo { filename, content_base64 }`. Tidak ada `mimeType`; jenis berkas dibaca dari isi |
| Tidak ada foto | `photo` wajib, JPG/PNG ≤1 MB |
| Tidak ada `gender` | `gender` wajib, `M` atau `F` |
| Tidak ada `willing_other_position` | Wajib, boolean |
| `MAX_CV_BYTES = 2 MB` | Foto ≤1 MB dan surat lamaran ≤1 MB setelah didekode; body total dijaga ≤ 3 MB |
| Email ≤254 | Email ≤150 |
| Nama ≤100 | Server menerima ≤150. Batas portal yang lebih ketat tidak masalah |
| Regex HP `^(?:\+62\|62\|0)8\d{7,11}$` | Server: `^[0-9+\-\s()]+$`, ≤30. Regex portal yang lebih ketat boleh dipertahankan untuk HP pelamar. Untuk HP referensi, pertimbangkan regex server supaya nomor kantor atau telepon rumah tetap diterima |

**Respons lamaran dan status**

| Tebakan lama | Kontrak resmi |
|---|---|
| `{ data: { kode, submittedAt } }`, format `LMR-2026-0001` | `{ reference_code, status: { code, label } }`, format `ZS-XXXXXXXX` |
| `ApplicationStatus.kode` | `reference_code` |
| `jobTitle` | `job_title` (bisa `null`) |
| `stage`: 10 tahapan internal + `ditolak`, dengan `STAGE_LABELS` milik portal | `status.code`: 5 nilai publik (`received`, `in_process`, `offer`, `hired`, `not_selected`) beserta `label` dari server |
| `rejectedAtStage` | Tidak ada. Tahap internal tidak dikirim ke portal |
| `submittedAt` | Tidak ada |
| `updatedAt` | `updated_at` (ISO 8601 dengan offset, bisa `null`) |

**Error 422**

| Tebakan lama | Kontrak resmi |
|---|---|
| Format Laravel `{ message, errors }` | Benar |
| `toField()` mengambil segmen pertama key (`cv.contentBase64` → `cv`) | Key sekarang bersarang (`cv.education.0.level`). Dengan kode lama, semua error CV akan jatuh ke satu field "CV" yang sudah tidak ada. Pakai pemetaan di 7.1 |

**Tanda tangan (`signature.ts`)**

Semua asumsi di `signature.ts` benar: timestamp dalam detik, nonce 16 byte hex (32 karakter, masuk rentang 16-64), METHOD huruf besar, hash body dan signature dalam hex huruf kecil. Fungsi yang ada bisa dipakai apa adanya. Label "ASUMSI"-nya tinggal dihapus.

## 11. Daftar periksa uji terima (tim portal)

Jalankan terhadap HRIS staging atau produksi dengan kredensial uji dari admin HRIS. Lowongan uji disiapkan BSD.

**Tanda tangan dan koneksi**

- [ ] `signRequest` menghasilkan dua signature contoh di bagian 3 dengan timestamp dan nonce yang sama.
- [ ] `GET /jobs` menjawab 200 dengan `data` dan `meta`.
- [ ] Request dengan secret salah menjawab 401.
- [ ] Mengirim ulang header yang sama persis menjawab 401 "Request ganda.".
- [ ] Secret tidak ada di bundel browser (cari potongan secret di `.next/static`, hasilnya harus kosong).
- [ ] Jam server portal tersinkron NTP.

**Lowongan**

- [ ] Daftar menampilkan `unit`, `contract_type`, `close_date`, dan paginasi bila lowongan lebih dari satu halaman.
- [ ] Detail menampilkan `description`, `requirements` (baris baru terlihat), dan `qualifications` (aman bila `null`).
- [ ] Slug yang tidak ada menampilkan halaman tidak ditemukan.

**Lamaran**

- [ ] `contoh-lamaran-minimal.json` (dengan `job_slug` dan email diganti) diterima: 201 dan `reference_code` tampil.
- [ ] `contoh-lamaran.json` diterima. Sesuaikan `cv.available_from` bila tanggalnya sudah lewat.
- [ ] Body yang dihasilkan form lolos `lamaran.schema.json` untuk beberapa variasi isian.
- [ ] Lulusan baru bisa mengirim tanpa pengalaman, organisasi, pelatihan, bahasa, prestasi, dan referensi.
- [ ] Foto ponsel 5 MB dikompres di browser dan diterima. Foto HEIC atau WebP yang tidak bisa diproses menampilkan pesan yang jelas.
- [ ] PDF yang diganti namanya menjadi `.jpg` ditolak (422 pada `photo`).
- [ ] Surat lamaran PDF diterima. Berkas `.docx` atau gambar ditolak dengan pesan yang benar di langkah 5.
- [ ] Lamaran tanpa surat lamaran diterima.
- [ ] Lampiran sertifikat (JPG) dan transkrip (PDF) diterima, dan tampil di detail pelamar HRIS dengan jenis yang benar.
- [ ] Lampiran `.docx` atau lebih dari 2 MB ditolak di portal dengan pesan yang jelas. Bila lolos ke API, 422 pada `attachments.{i}` membuka langkah 6.
- [ ] Tombol tambah lampiran nonaktif setelah 5 berkas.
- [ ] Foto, surat lamaran, dan lampiran yang totalnya lebih dari 5 MB ditolak oleh portal sendiri (cek ukuran body) sebelum API dipanggil.
- [ ] Error 422 pada `cv.education.0.level`, `cv.experiences.1.end_month`, dan `photo` membuka langkah yang benar dan menandai field yang benar.
- [ ] Email yang sama untuk lowongan yang sama menampilkan pesan netral.
- [ ] Lowongan yang ditutup di tengah pengisian menampilkan pesan umum (422 `job_slug`).
- [ ] Tidak ada retry otomatis untuk POST. Retry GET memakai nonce baru.
- [ ] 429 menampilkan pesan "coba lagi" tanpa menghapus isian.
- [ ] Isian form masih ada setelah gagal kirim (jaringan, 5xx, 429).

**Status**

- [ ] Kode + email yang benar menampilkan `job_title` dan `status.label`.
- [ ] Kode benar dengan email salah menampilkan pesan yang sama seperti kode salah.
- [ ] Kode dalam huruf kecil tetap ditemukan.

**Privasi**

- [ ] Log server portal tidak berisi body, email, nomor HP, atau base64 berkas (cek log setelah mengirim lamaran uji).
- [ ] Tidak ada data pelamar di database, cache, atau layanan pihak ketiga milik portal.
- [ ] Tidak ada `sessionStorage` berisi data pelamar setelah lamaran terkirim (hapus setelah sukses).
