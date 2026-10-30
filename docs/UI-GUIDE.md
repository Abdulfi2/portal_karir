# UI Guide (shadcn/ui + Base UI)

Panduan singkat untuk halaman portal karir. Komponen ada di `components/ui/` (shadcn style `base-rhea`, primitif **Base UI** `@base-ui/react`, bukan Radix).

## Aturan dasar

- **`components/ui/<shadcn>.tsx` = kode vendor. Jangan diedit.** Ubah tampilan lewat `className` di pemakaian, atau lewat variabel tema di `app/globals.css`. Kalau komponen benar-benar tidak bisa dipakai, laporkan ke PM.
- **Tidak ada barrel.** Import per file, konvensi shadcn:
  ```tsx
  import { Button, buttonVariants } from "@/components/ui/button";
  import { Container } from "@/components/ui/container";
  import { cn } from "@/lib/utils";
  ```
  `@/components/ui` (index.ts), `cn.ts`, `field-styles.ts`, `field-error.tsx`, `empty-state.tsx` sudah dihapus.
- Komponen milik proyek (bukan shadcn): `components/ui/container.tsx` (`Container`). Header/footer: `components/site-header.tsx`, `site-nav.tsx`, `site-footer.tsx`.
- **Warna:** pakai token semantik (`bg-primary`, `text-foreground`, `text-muted-foreground`, `border-border`, `text-destructive`) atau token brand (`zs-green`, `zs-green-dark`, `zs-orange`, `zs-orange-dark`, `zs-text`, `zs-gray`, `zs-gray-soft`). Jangan hex mentah, jangan warna Tailwind bawaan (`blue-500` dll).
- **Font:** `font-sans` = Poppins (body, default), `font-heading` = Montserrat. `h1`–`h4` otomatis Montserrat + hijau.
- **Tema terang saja.** `dark:` di komponen tidak pernah aktif. Jangan tambahkan kelas `dark`.
- **Target sentuh 44px.** Tombol shadcn default hanya 32px (`h-8`). Untuk tombol di halaman pakai `size="lg" className="h-11 px-5"`. Input/NativeSelect/SelectTrigger sudah diberi `min-height: 44px` secara global.

## Pemetaan tema

| Variabel | Nilai | Catatan |
|---|---|---|
| `--primary` / `-foreground` | `#5a741d` / putih | zs-green-dark, 5.3:1 |
| `--foreground`, `--card-foreground`, `--popover-foreground` | `#3f3a3a` | zs-text |
| `--background`, `--card`, `--popover` | `#ffffff` | |
| `--secondary` / `-foreground` | `#e6e6e6` / `#3f3a3a` | zs-gray |
| `--muted`, `--accent` | `#f5f5f5` | zs-gray-soft |
| `--muted-foreground` | `#6f6b6b` | zs-text 75%, 5.3:1 (4.8:1 di atas muted) |
| `--border`, `--input` | `#e6e6e6` | |
| `--ring` | `#ef6905` | zs-orange |
| `--destructive` | `#b91c1c` | merah khusus error (bukan warna brand), 6.5:1 |
| `--radius` | `0.5rem` | |

Tambahan global di `globals.css` (di luar `@layer`, jadi menang atas kelas komponen):
- `:focus-visible` = outline oranye 3px (kecuali elemen `tabindex="-1"`).
- Input, Textarea, NativeSelect, SelectTrigger, Checkbox (belum dicentang) diberi garis `#8c8989` (3.5:1). Garis fokus/error bawaan tetap jalan. Akibatnya `className="border-..."` di field tidak berlaku kecuali saat fokus/invalid.

## Button

```tsx
import { Button } from "@/components/ui/button";

<Button type="submit" size="lg" className="h-11 px-5">Kirim lamaran</Button>
<Button variant="outline" size="lg" className="h-11 px-5" onClick={retry}>Coba lagi</Button>
```

Variant: `default` (hijau, CTA utama), `outline` (pengganti `secondary` lama), `secondary` (abu), `ghost`, `link`, `destructive`.

**Gotcha:** Base UI `Button` default-nya `type="button"` (sudah dites). Tombol submit form **wajib** `type="submit"`.

### Link yang tampil seperti tombol

Base UI melarang merender `<a>` lewat `render` milik Button (semantik link vs tombol). Pakai `Link` biasa + `buttonVariants`. `buttonVariants` aman dipakai di Server Component.

```tsx
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

<Link href="/lowongan" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
  Lihat lowongan
</Link>
<Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
  Kembali ke beranda
</Link>
```

Override kelas harus lewat `cn(...)` (tailwind-merge). Jangan `buttonVariants({ className })`: cva hanya menyambung string, jadi `h-9` dan `h-11` bentrok.

## Alert

Variant hanya `default` dan `destructive`. `Alert` selalu memasang `role="alert"`; untuk info/sukses timpa dengan `role="status"`.

```tsx
import { CircleAlertIcon, CircleCheckIcon, InfoIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

{/* Error */}
<Alert variant="destructive">
  <CircleAlertIcon aria-hidden="true" />
  <AlertTitle>Lamaran belum terkirim</AlertTitle>
  <AlertDescription>Periksa kembali isian yang ditandai.</AlertDescription>
</Alert>

{/* Info */}
<Alert role="status" className="bg-muted">
  <InfoIcon aria-hidden="true" />
  <AlertTitle>Lowongan ditutup</AlertTitle>
  <AlertDescription>Lowongan ini tidak lagi menerima lamaran.</AlertDescription>
</Alert>

{/* Sukses */}
<Alert role="status" className="border-zs-green bg-zs-green/10 text-zs-green-dark">
  <CircleCheckIcon aria-hidden="true" />
  <AlertTitle className="font-semibold">Lamaran terkirim</AlertTitle>
  <AlertDescription className="text-foreground">Kode lamaran Anda: ...</AlertDescription>
</Alert>
```

Ikon `<svg>` harus anak langsung pertama `Alert` agar grid ikon aktif. `AlertDescription` berwarna `text-muted-foreground`.

## Form field

Pakai `Field`, `FieldLabel`, `FieldDescription`, `FieldError` dari `@/components/ui/field`. Validasi tetap di server; atribut `required` hanya bantuan.

```tsx
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const err = errors.email; // string | undefined
<Field data-invalid={err ? true : undefined}>
  <FieldLabel htmlFor="email">
    Email <span aria-hidden="true" className="text-zs-orange-dark">*</span>
  </FieldLabel>
  <Input
    id="email"
    name="email"
    type="email"
    autoComplete="email"
    required
    defaultValue={values?.email}
    aria-invalid={err ? true : undefined}
    aria-describedby={err ? "email-help email-error" : "email-help"}
  />
  <FieldDescription id="email-help">Kami kirim kode lamaran ke email ini.</FieldDescription>
  <FieldError id="email-error">{err}</FieldError>
</Field>
```

- Tanda wajib: `*` dengan `aria-hidden` + `required` di input. Tulis sekali di atas form: "Kolom bertanda * wajib diisi."
- `data-invalid` di `Field` membuat label & teks merah. `aria-invalid` di kontrol memberi garis merah.
- `FieldError` tidak merender apa pun bila kosong, dan memakai `role="alert"`. Hanya referensikan id-nya di `aria-describedby` bila ada error.
- `Label` tidak punya prop `required` lagi; `Checkbox` tidak punya prop `label` lagi.
- Kelompokkan beberapa field dengan `<FieldGroup>`; radio/checkbox berkelompok dengan `<FieldSet>` + `<FieldLegend>`.
- `Input` (Base UI) merender `<input>` native biasa: `name`, `defaultValue`, `type="file"`, `accept` jalan normal di `FormData`.
- `Textarea` = `<textarea>` biasa (auto-tinggi lewat `field-sizing-content`; tambah `className="min-h-32"` bila perlu).

### Checkbox di `<form>` native

Sudah dites (render SSR): Base UI `Checkbox` merender `<span role="checkbox">` + **`<input type="checkbox">` tersembunyi** di sebelahnya yang membawa `name`, `value`, `required`, dan `checked`. Jadi ikut `FormData` seperti checkbox native:

- Dicentang mengirim `value` (atau `"on"` bila `value` tidak diberi). Tidak dicentang tidak mengirim apa-apa (`uncheckedValue` bisa mengubahnya).
- `id` dipasang ke input tersembunyi, sedangkan `aria-invalid` / `aria-describedby` dipasang ke `span role="checkbox"`. Setelah hidrasi Base UI menyambungkan `aria-labelledby` dari `<label htmlFor>` ke span.

```tsx
import { Checkbox } from "@/components/ui/checkbox";

<Field orientation="horizontal" data-invalid={err ? true : undefined}>
  <Checkbox
    id="consent"
    name="consent"
    value="1"            // actions.ts memeriksa formData.get("consent") === "1"
    required
    defaultChecked={values?.consent}
    aria-invalid={err ? true : undefined}
    aria-describedby={err ? "consent-error" : undefined}
  />
  <FieldLabel htmlFor="consent" className="font-normal leading-normal">
    Saya menyetujui pemrosesan data pribadi saya ...
  </FieldLabel>
</Field>
<FieldError id="consent-error">{err}</FieldError>
```

### Select vs NativeSelect

Untuk form pakai **`NativeSelect`** (`@/components/ui/native-select`): `<select>` asli, jalan tanpa JS, picker native di HP, langsung masuk `FormData`.

```tsx
<NativeSelect id="pendidikan" name="pendidikan" className="w-full" aria-invalid={...}>
  <NativeSelectOption value="">Pilih…</NativeSelectOption>
  <NativeSelectOption value="s1">S1</NativeSelectOption>
</NativeSelect>
```

`className` masuk ke **wrapper** (default `w-fit`, jadi tambahkan `w-full`); props lain (`id`, `name`, `aria-*`) masuk ke `<select>`. `Select` (Base UI, popup kustom) hanya bila butuh tampilan khusus. Ia butuh JS dan komposisi lebih banyak.

## Badge

Variant: `default | secondary | destructive | outline | ghost | link`. Tidak ada prop `tone` lagi. Pemetaan jenis kerja:

| Jenis | Badge |
|---|---|
| `tetap` | `<Badge>` (hijau, teks putih) |
| `kontrak` | `<Badge variant="outline" className="border-zs-orange text-zs-orange-dark">` |
| `magang`, `relawan` | `<Badge variant="secondary">` |

## Card

```tsx
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

<Card>
  <CardHeader>
    <CardTitle><h2 className="text-lg">Staf Keuangan</h2></CardTitle>
    <CardDescription>Karawang · Kontrak</CardDescription>
  </CardHeader>
  <CardContent>…</CardContent>
  <CardFooter>…</CardFooter>
</Card>
```

`CardTitle` adalah `<div>`, bukan heading. Taruh `h2`/`h3` di dalamnya agar struktur heading benar. `size="sm"` untuk padding lebih rapat.

## Empty (pengganti EmptyState)

```tsx
import { BriefcaseIcon } from "lucide-react";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";

<Empty className="border bg-muted">
  <EmptyHeader>
    <EmptyMedia variant="icon"><BriefcaseIcon aria-hidden="true" /></EmptyMedia>
    <EmptyTitle>Belum ada lowongan terbuka</EmptyTitle>
    <EmptyDescription>Silakan kembali lagi nanti.</EmptyDescription>
  </EmptyHeader>
  <EmptyContent>{/* tombol/Link */}</EmptyContent>
</Empty>
```

`Empty` memakai `border-dashed` tapi tanpa lebar garis; tambahkan `border` agar garis tampil.

## Skeleton & Spinner

```tsx
<Skeleton className="h-6 w-2/3 bg-zs-gray" />   // bg-muted bawaan sangat samar di atas putih
<Spinner aria-label="Memproses" />               // label bawaan "Loading" (Inggris)
```

Tombol kirim saat pending: `<Button type="submit" disabled={pending}>{pending && <Spinner aria-hidden="true" />}Mengirim…</Button>` (beri `aria-hidden` pada Spinner bila teks tombol sudah menjelaskan). Bungkus area loading dengan `aria-busy="true"`.

## Ikon

`lucide-react`, nama dengan akhiran `Icon` (`MapPinIcon`, `CalendarIcon`, `ArrowLeftIcon`). Ikon dekoratif selalu `aria-hidden="true"`; tombol hanya-ikon wajib punya teks `sr-only`. Ukuran otomatis 16px di Button/Badge/Alert; ubah dengan `className="size-5"`.

## Gotcha lain

- Hover tombol `default` (`bg-primary/80`) kontras teks putihnya ~3.9:1. Hanya sesaat saat hover, diterima.
- Komponen yang punya teks bawaan Inggris: `SheetContent` (tombol "Close"; pakai `showCloseButton={false}` dan `SheetClose` sendiri, lihat `components/site-nav.tsx`), `Spinner` ("Loading").
- `Sheet`, `Checkbox`, `Field`, `Label`, `Select` adalah Client Component (`"use client"` di file vendor). Boleh dipakai dari Server Component selama props-nya serializable (tanpa fungsi).
- `app/global-error.tsx` tidak memuat next/font, jadi fontnya fallback Arial.

## Catatan tambahan (dari migrasi halaman)

- `Card` memakai `ring-1`, bukan border: untuk efek hover/aksen pakai kelas `ring-*`, bukan `border-*`.
- `CardFooter` dengan `.border-t` memaksa padding atas `--card-spacing`; `pt-*` biasa tidak menang.
- Komponen klien yang memakai `usePathname()`/`useSearchParams()` di layout harus dibungkus `<Suspense>` (cacheComponents). Contoh: `SiteNav` + `SiteNavFallback` di `components/site-header.tsx`.
- `Spinner` bawaan berlabel "Loading": beri `aria-hidden` dan tulis teks status sendiri.
