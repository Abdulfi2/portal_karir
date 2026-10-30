"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CopyIcon,
  FileTextIcon,
  InfoIcon,
  UploadIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

import { submitApplicationAction } from "./actions";
import {
  FIELD_LABELS,
  FIELDS,
  MAX_COVER_LETTER_CHARS,
  MAX_CV_BYTES,
  MAX_CV_LABEL,
  type ApplyState,
  type FieldName,
} from "./shared";

const initialState: ApplyState = { status: "idle" };

const fieldId = (name: FieldName) => `lamar-${name}`;
const errorId = (name: FieldName) => `lamar-${name}-error`;
const hintId = (name: FieldName) => `lamar-${name}-hint`;

const linkButton = cn(buttonVariants({ size: "lg" }), "h-11 px-5");
const legendClass = "mb-1 font-heading text-lg font-semibold text-zs-green-dark";

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-zs-orange-dark">
      *
    </span>
  );
}

/** "350 KB" / "1,4 MB". */
function formatBytes(bytes: number): string {
  const fmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
  if (bytes >= 1024 * 1024) return `${fmt.format(bytes / (1024 * 1024))} MB`;
  return `${fmt.format(Math.max(1, Math.round(bytes / 1024)))} KB`;
}

export function ApplyForm({ jobSlug, jobTitle }: { jobSlug: string; jobTitle: string }) {
  const [state, formAction, pending] = useActionState(submitApplicationAction, initialState);
  // Cek ukuran CV di browser agar berkas besar tidak terkirim (server tetap memvalidasi ulang).
  const [cvClientError, setCvClientError] = useState<string | null>(null);
  // Nama & ukuran berkas terpilih, hanya untuk tampilan (tidak disimpan di mana pun).
  const [cvFile, setCvFile] = useState<{ name: string; size: number } | null>(null);
  // React mengosongkan form setelah action selesai, jadi info berkas ikut direset saat state berganti.
  const [prevState, setPrevState] = useState(state);
  if (state !== prevState) {
    setPrevState(state);
    setCvFile(null);
  }
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const cvRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus();
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-zs-green/15 text-zs-green-dark">
            <CircleCheckIcon aria-hidden="true" className="size-7" />
          </span>
          <h2 ref={successRef} tabIndex={-1} className="text-2xl outline-none">
            Lamaran berhasil dikirim
          </h2>
          <p className="text-base">
            Terima kasih telah melamar posisi <strong>{jobTitle}</strong>.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-zs-green bg-zs-green/10 p-5 text-center">
          <p className="text-sm font-semibold">Kode lamaran Anda</p>
          <p className="font-mono text-3xl font-bold tracking-wider break-all text-zs-green-dark select-all sm:text-4xl">
            {state.kode}
          </p>
          <CopyCodeButton kode={state.kode} />
        </div>

        <Alert role="status" className="bg-muted">
          <InfoIcon aria-hidden="true" />
          <AlertTitle className="font-semibold">Simpan kode ini</AlertTitle>
          <AlertDescription className="text-foreground">
            Catat atau tangkap layar kode di atas. Kode ini tidak ditampilkan lagi setelah Anda meninggalkan halaman.
            Untuk mengecek status lamaran, Anda memerlukan kode ini dan email yang Anda pakai saat melamar.
          </AlertDescription>
        </Alert>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link href="/status" className={linkButton}>
            Cek Status Lamaran
          </Link>
          <Link href="/lowongan" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}>
            Lihat Lowongan Lain
          </Link>
        </div>
      </div>
    );
  }

  const errors = state.status === "error" ? state.fieldErrors : {};
  const values = state.status === "error" ? state.values : null;
  const cvError = cvClientError ?? errors.cv;
  const listed = FIELDS.filter((name) => errors[name]);

  const describedBy = (name: FieldName, hasHint = false) =>
    [hasHint && hintId(name), (name === "cv" ? cvError : errors[name]) && errorId(name)].filter(Boolean).join(" ") ||
    undefined;
  const invalid = (name: FieldName) => ((name === "cv" ? cvError : errors[name]) ? true : undefined);

  function checkCv(): string | null {
    const file = cvRef.current?.files?.[0];
    if (file && file.size > MAX_CV_BYTES) return `Ukuran CV maksimal ${MAX_CV_LABEL}. Pilih berkas yang lebih kecil.`;
    return null;
  }

  function onCvChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    setCvFile(file ? { name: file.name, size: file.size } : null);
    setCvClientError(checkCv());
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const error = checkCv();
    setCvClientError(error);
    if (error) {
      event.preventDefault();
      cvRef.current?.focus();
    }
  }

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate aria-busy={pending}>
      <input type="hidden" name="jobSlug" value={jobSlug} />

      <FieldGroup className="gap-8">
        {state.status === "error" && (
          <div ref={summaryRef} tabIndex={-1}>
            <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
              <CircleAlertIcon aria-hidden="true" />
              <AlertTitle className="font-semibold">Lamaran belum terkirim</AlertTitle>
              <AlertDescription className="text-destructive [&_p:not(:last-child)]:mb-1">
                {state.message && <p>{state.message}</p>}
                {listed.length > 0 && (
                  <>
                    <p>Periksa isian berikut:</p>
                    <ul className="mt-1 list-disc pl-5">
                      {listed.map((name) => (
                        <li key={name}>
                          <a
                            href={`#${fieldId(name)}`}
                            className="font-semibold"
                            onClick={
                              name === "consent"
                                ? (event) => {
                                    // id Checkbox Base UI ada di input tersembunyi; fokuskan kotak centangnya.
                                    event.preventDefault();
                                    consentRef.current?.focus();
                                  }
                                : undefined
                            }
                          >
                            {FIELD_LABELS[name]}
                          </a>
                          : {errors[name]}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </AlertDescription>
            </Alert>
          </div>
        )}

        <p className="text-sm text-muted-foreground">
          Kolom bertanda <RequiredMark /> wajib diisi.
        </p>

        <FieldSet>
          <FieldLegend className={legendClass}>Data diri</FieldLegend>
          <FieldGroup>
            <Field data-invalid={invalid("fullName")}>
              <FieldLabel htmlFor={fieldId("fullName")} className="gap-1">
                Nama lengkap <RequiredMark />
              </FieldLabel>
              <Input
                id={fieldId("fullName")}
                name="fullName"
                autoComplete="name"
                required
                maxLength={100}
                defaultValue={values?.fullName}
                aria-invalid={invalid("fullName")}
                aria-describedby={describedBy("fullName")}
              />
              <FieldError id={errorId("fullName")}>{errors.fullName}</FieldError>
            </Field>

            <div className="grid gap-6 sm:grid-cols-2">
              <Field data-invalid={invalid("email")}>
                <FieldLabel htmlFor={fieldId("email")} className="gap-1">
                  Email <RequiredMark />
                </FieldLabel>
                <Input
                  id={fieldId("email")}
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  maxLength={254}
                  defaultValue={values?.email}
                  aria-invalid={invalid("email")}
                  aria-describedby={describedBy("email", true)}
                />
                <FieldDescription id={hintId("email")}>Dipakai untuk cek status lamaran.</FieldDescription>
                <FieldError id={errorId("email")}>{errors.email}</FieldError>
              </Field>

              <Field data-invalid={invalid("phone")}>
                <FieldLabel htmlFor={fieldId("phone")} className="gap-1">
                  No. HP <RequiredMark />
                </FieldLabel>
                <Input
                  id={fieldId("phone")}
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  required
                  maxLength={20}
                  placeholder="081234567890"
                  defaultValue={values?.phone}
                  aria-invalid={invalid("phone")}
                  aria-describedby={describedBy("phone")}
                />
                <FieldError id={errorId("phone")}>{errors.phone}</FieldError>
              </Field>

              <Field data-invalid={invalid("birthDate")}>
                <FieldLabel htmlFor={fieldId("birthDate")} className="gap-1">
                  Tanggal lahir <RequiredMark />
                </FieldLabel>
                <Input
                  id={fieldId("birthDate")}
                  name="birthDate"
                  type="date"
                  autoComplete="bday"
                  required
                  defaultValue={values?.birthDate}
                  aria-invalid={invalid("birthDate")}
                  aria-describedby={describedBy("birthDate")}
                />
                <FieldError id={errorId("birthDate")}>{errors.birthDate}</FieldError>
              </Field>
            </div>

            <Field data-invalid={invalid("address")}>
              <FieldLabel htmlFor={fieldId("address")} className="gap-1">
                Alamat <RequiredMark />
              </FieldLabel>
              <Textarea
                id={fieldId("address")}
                name="address"
                autoComplete="street-address"
                rows={3}
                required
                maxLength={500}
                defaultValue={values?.address}
                aria-invalid={invalid("address")}
                aria-describedby={describedBy("address")}
                className="min-h-24"
              />
              <FieldError id={errorId("address")}>{errors.address}</FieldError>
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSeparator />

        <FieldSet>
          <FieldLegend className={legendClass}>Dokumen</FieldLegend>
          <FieldGroup>
            <Field data-invalid={invalid("cv")}>
              <FieldLabel htmlFor={fieldId("cv")} className="gap-1">
                CV <RequiredMark />
              </FieldLabel>
              {/* Input file native transparan menutupi kotak: klik, seret-lepas, dan FormData tetap bawaan browser. */}
              <div
                className={cn(
                  "relative flex items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition-colors duration-200",
                  "border-muted-foreground/50 bg-muted/60 hover:border-zs-green hover:bg-zs-green/5",
                  "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
                  cvFile && "border-solid border-zs-green bg-zs-green/5",
                  cvError && "border-destructive bg-destructive/5 hover:border-destructive",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-11 shrink-0 items-center justify-center rounded-xl bg-background",
                    cvError ? "text-destructive" : "text-zs-green-dark",
                  )}
                >
                  {cvFile ? <FileTextIcon className="size-5" /> : <UploadIcon className="size-5" />}
                </span>
                <span aria-hidden="true" className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
                  {cvFile ? (
                    <>
                      <span className="truncate font-semibold text-foreground">{cvFile.name}</span>
                      <span className="text-muted-foreground">
                        {formatBytes(cvFile.size)} &middot; Klik untuk mengganti berkas
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-semibold text-foreground">Pilih berkas CV</span>
                      <span className="text-muted-foreground">Klik atau seret berkas PDF ke sini</span>
                    </>
                  )}
                </span>
                <input
                  ref={cvRef}
                  id={fieldId("cv")}
                  name="cv"
                  type="file"
                  accept="application/pdf,.pdf"
                  required
                  onChange={onCvChange}
                  aria-invalid={invalid("cv")}
                  aria-describedby={describedBy("cv", true)}
                  className="absolute inset-0 size-full cursor-pointer opacity-0"
                />
              </div>
              <FieldDescription id={hintId("cv")}>
                Format PDF, maksimal {MAX_CV_LABEL}.
                {values && " Demi keamanan, berkas perlu dipilih ulang setelah ada kesalahan."}
              </FieldDescription>
              <FieldError id={errorId("cv")}>{cvError}</FieldError>
            </Field>

            <Field data-invalid={invalid("coverLetter")}>
              <FieldLabel htmlFor={fieldId("coverLetter")} className="gap-1">
                Surat lamaran <span className="font-normal text-muted-foreground">(opsional)</span>
              </FieldLabel>
              <Textarea
                id={fieldId("coverLetter")}
                name="coverLetter"
                rows={6}
                maxLength={MAX_COVER_LETTER_CHARS}
                defaultValue={values?.coverLetter}
                aria-invalid={invalid("coverLetter")}
                aria-describedby={describedBy("coverLetter", true)}
                className="min-h-36"
              />
              <FieldDescription id={hintId("coverLetter")}>
                Ceritakan singkat motivasi Anda. Maksimal {MAX_COVER_LETTER_CHARS.toLocaleString("id-ID")} karakter.
              </FieldDescription>
              <FieldError id={errorId("coverLetter")}>{errors.coverLetter}</FieldError>
            </Field>
          </FieldGroup>
        </FieldSet>

        <FieldSeparator />

        <FieldSet>
          <FieldLegend className={legendClass}>Persetujuan</FieldLegend>
          <Field orientation="horizontal" data-invalid={invalid("consent")}>
            <Checkbox
              ref={consentRef}
              id={fieldId("consent")}
              name="consent"
              value="1" // actions.ts memeriksa formData.get("consent") === "1"
              required
              defaultChecked={values?.consent}
              aria-invalid={invalid("consent")}
              aria-describedby={describedBy("consent")}
            />
            <FieldContent>
              <FieldLabel htmlFor={fieldId("consent")} className="block font-normal leading-relaxed">
                Saya menyetujui LAZ Zakat Sukses memproses data pribadi saya (identitas, kontak, tanggal lahir, alamat,
                dan berkas lamaran) hanya untuk keperluan rekrutmen. Bila lamaran saya tidak diterima, data saya
                dianonimkan setelah 12 bulan sesuai kebijakan retensi lembaga. <RequiredMark />
              </FieldLabel>
              <FieldError id={errorId("consent")}>{errors.consent}</FieldError>
            </FieldContent>
          </Field>
        </FieldSet>

        <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-end">
          <Button type="submit" size="lg" disabled={pending} className="h-11 w-full px-6 sm:w-auto">
            {pending ? (
              <>
                <Spinner aria-hidden="true" />
                Mengirim lamaran...
              </>
            ) : (
              "Kirim Lamaran"
            )}
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}

function CopyCodeButton({ kode }: { kode: string }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(kode);
      setCopy("copied");
    } catch {
      setCopy("failed");
    }
  }

  return (
    <div className="flex flex-col items-center gap-1.5">
      <Button variant="outline" size="lg" className="h-11 px-5" onClick={onCopy}>
        {copy === "copied" ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
        {copy === "copied" ? "Kode tersalin" : "Salin kode"}
      </Button>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {copy === "copied" && "Kode lamaran sudah disalin ke clipboard."}
        {copy === "failed" && "Gagal menyalin. Silakan salin kode secara manual."}
      </p>
    </div>
  );
}
