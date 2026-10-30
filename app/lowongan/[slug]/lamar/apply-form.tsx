"use client";

import { useActionState, useEffect, useRef, useState, type FormEvent } from "react";

import { Alert, Button, Checkbox, FieldError, Input, Label, Textarea } from "@/components/ui";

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

export function ApplyForm({ jobSlug, jobTitle }: { jobSlug: string; jobTitle: string }) {
  const [state, formAction, pending] = useActionState(submitApplicationAction, initialState);
  // Cek ukuran CV di browser agar berkas besar tidak terkirim (server tetap memvalidasi ulang).
  const [cvClientError, setCvClientError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);
  const cvRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.status === "error") summaryRef.current?.focus();
    if (state.status === "success") successRef.current?.focus();
  }, [state]);

  if (state.status === "success") {
    return (
      <div>
        <h2 ref={successRef} tabIndex={-1} className="text-2xl outline-none">
          Lamaran berhasil dikirim
        </h2>
        <p className="mt-2">
          Terima kasih telah melamar posisi <strong>{jobTitle}</strong>.
        </p>
        <div className="mt-6 rounded-md border-2 border-dashed border-zs-green bg-zs-green/10 p-5 text-center">
          <p className="text-sm font-semibold">Kode lamaran Anda</p>
          <p className="mt-1 font-mono text-3xl font-bold tracking-wider text-zs-green-dark break-all select-all sm:text-4xl">
            {state.kode}
          </p>
        </div>
        <Alert variant="info" title="Simpan kode ini" className="mt-6">
          Catat atau tangkap layar kode di atas. Kode ini tidak ditampilkan lagi setelah Anda meninggalkan halaman.
          Untuk mengecek status lamaran, Anda memerlukan kode ini dan email yang Anda pakai saat melamar.
        </Alert>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/status">Cek Status Lamaran</Button>
          <Button href="/lowongan" variant="secondary">
            Lihat Lowongan Lain
          </Button>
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

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    const error = checkCv();
    setCvClientError(error);
    if (error) {
      event.preventDefault();
      cvRef.current?.focus();
    }
  }

  return (
    <form action={formAction} onSubmit={onSubmit} noValidate aria-busy={pending} className="space-y-6">
      <input type="hidden" name="jobSlug" value={jobSlug} />

      {state.status === "error" && (
        <div ref={summaryRef} tabIndex={-1}>
          <Alert variant="error" title="Lamaran belum terkirim">
            {state.message && <p>{state.message}</p>}
            {listed.length > 0 && (
              <>
                <p className={state.message ? "mt-2" : undefined}>Periksa isian berikut:</p>
                <ul className="mt-1 list-disc pl-5">
                  {listed.map((name) => (
                    <li key={name}>
                      <a href={`#${fieldId(name)}`} className="font-semibold underline">
                        {FIELD_LABELS[name]}
                      </a>
                      : {errors[name]}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Alert>
        </div>
      )}

      <p className="text-sm">
        Kolom bertanda <span className="text-zs-orange-dark">*</span> wajib diisi.
      </p>

      <div>
        <Label htmlFor={fieldId("fullName")} required>
          Nama lengkap
        </Label>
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
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <Label htmlFor={fieldId("email")} required>
            Email
          </Label>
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
          <p id={hintId("email")} className="mt-1.5 text-sm">
            Dipakai untuk cek status lamaran.
          </p>
          <FieldError id={errorId("email")}>{errors.email}</FieldError>
        </div>

        <div>
          <Label htmlFor={fieldId("phone")} required>
            No. HP
          </Label>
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
        </div>
      </div>

      <div className="sm:max-w-xs">
        <Label htmlFor={fieldId("birthDate")} required>
          Tanggal lahir
        </Label>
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
      </div>

      <div>
        <Label htmlFor={fieldId("address")} required>
          Alamat
        </Label>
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
        />
        <FieldError id={errorId("address")}>{errors.address}</FieldError>
      </div>

      <div>
        <Label htmlFor={fieldId("cv")} required>
          CV
        </Label>
        <Input
          ref={cvRef}
          id={fieldId("cv")}
          name="cv"
          type="file"
          accept="application/pdf,.pdf"
          required
          onChange={() => setCvClientError(checkCv())}
          aria-invalid={invalid("cv")}
          aria-describedby={describedBy("cv", true)}
          className="cursor-pointer file:mr-3 file:cursor-pointer file:rounded file:border-0 file:bg-zs-gray-soft file:px-3 file:py-1.5 file:font-semibold file:text-zs-text"
        />
        <p id={hintId("cv")} className="mt-1.5 text-sm">
          Format PDF, maksimal {MAX_CV_LABEL}.
          {values && " Demi keamanan, berkas perlu dipilih ulang setelah ada kesalahan."}
        </p>
        <FieldError id={errorId("cv")}>{cvError}</FieldError>
      </div>

      <div>
        <Label htmlFor={fieldId("coverLetter")}>
          Surat lamaran <span className="font-normal">(opsional)</span>
        </Label>
        <Textarea
          id={fieldId("coverLetter")}
          name="coverLetter"
          rows={6}
          maxLength={MAX_COVER_LETTER_CHARS}
          defaultValue={values?.coverLetter}
          aria-invalid={invalid("coverLetter")}
          aria-describedby={describedBy("coverLetter", true)}
        />
        <p id={hintId("coverLetter")} className="mt-1.5 text-sm">
          Ceritakan singkat motivasi Anda. Maksimal {MAX_COVER_LETTER_CHARS.toLocaleString("id-ID")} karakter.
        </p>
        <FieldError id={errorId("coverLetter")}>{errors.coverLetter}</FieldError>
      </div>

      <div>
        <Checkbox
          id={fieldId("consent")}
          name="consent"
          value="1"
          required
          defaultChecked={values?.consent}
          aria-invalid={invalid("consent")}
          aria-describedby={describedBy("consent")}
          label={
            <>
              Saya menyetujui LAZ Zakat Sukses memproses data pribadi saya (identitas, kontak, tanggal lahir, alamat,
              dan berkas lamaran) hanya untuk keperluan rekrutmen. Bila lamaran saya tidak diterima, data saya
              dianonimkan setelah 12 bulan sesuai kebijakan retensi lembaga.
              <span className="ml-0.5 text-zs-orange-dark" aria-hidden="true">
                *
              </span>
            </>
          }
        />
        <FieldError id={errorId("consent")}>{errors.consent}</FieldError>
      </div>

      <Button type="submit" disabled={pending} className="w-full sm:w-auto">
        {pending ? "Mengirim lamaran..." : "Kirim Lamaran"}
      </Button>
    </form>
  );
}
