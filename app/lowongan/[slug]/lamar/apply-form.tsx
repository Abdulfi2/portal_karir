"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  CircleAlertIcon,
  CircleCheckIcon,
  CopyIcon,
  InfoIcon,
  SendIcon,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { LIMITS } from "@/lib/career/career-api";
import { cn } from "@/lib/utils";

import type { AttachmentRow } from "./_components/attachments-input";
import { initialDraft, setIn, toPayload, withoutErrors, type Draft } from "./_components/draft";
import { labelForErrorKey } from "./_components/error-labels";
import { fieldId, RequiredMark } from "./_components/fields";
import { StepEducation } from "./_components/step-education";
import { StepExperience } from "./_components/step-experience";
import { StepExtra } from "./_components/step-extra";
import { StepPersonal } from "./_components/step-personal";
import { StepPhoto, type PhotoValue } from "./_components/step-photo";
import { StepReview } from "./_components/step-review";
import { StepSkills } from "./_components/step-skills";
import { StepIndicator } from "./_components/wizard-nav";
import { submitApplicationAction } from "./actions";
import { SUBMIT_UNCERTAIN_MESSAGE, todayInJakarta, type ApplyState } from "./shared";
import { normalizePayload, STEPS, stepForErrorKey, validateApplication, type FieldErrors } from "./validation";

const initialState: ApplyState = { status: "idle" };
const STEP_TITLES = STEPS.map((s) => s.title);
const LAST_STEP = STEP_TITLES.length;
const REVIEW_STEP = LAST_STEP;

/**
 * Server Action yang tidak melempar. Bila panggilannya sendiri gagal (offline, deployment baru
 * "Failed to find Server Action", 502/504 proxy, body terlalu besar), error tidak sampai ke error.tsx
 * (isian dan berkas akan hilang); hasilnya dianggap belum pasti seperti status 0 dari API.
 */
async function submitSafely(prev: ApplyState, formData: FormData): Promise<ApplyState> {
  try {
    return await submitApplicationAction(prev, formData);
  } catch {
    return { status: "error", fieldErrors: {}, formError: SUBMIT_UNCERTAIN_MESSAGE };
  }
}

const linkButton = cn(buttonVariants({ size: "lg" }), "h-11 px-5");

/** Payload yang dikirim & divalidasi: "masih menempuh/bekerja" -> null, lalu dirapikan seperti di server. */
const buildPayload = (draft: Draft) => normalizePayload(toPayload(draft));

/** Berkas yang akan dikirim. */
interface Files {
  photo: PhotoValue | null;
  coverLetter: File | null;
  attachments: AttachmentRow[];
}

/** Ukuran gabungan semua berkas terpilih (dibatasi HRIS: LIMITS.filesTotalMaxBytes). */
function filesTotalBytes({ photo, coverLetter, attachments }: Files): number {
  return (photo?.file.size ?? 0) + (coverLetter?.size ?? 0) + attachments.reduce((n, a) => n + (a.file?.size ?? 0), 0);
}

/** Validasi seluruh isian (cermin aturan HRIS) ditambah berkas, yang tidak ada di payload JSON. */
function validateAll(draft: Draft, files: Files): FieldErrors {
  const errors = { ...validateApplication(buildPayload(draft), todayInJakarta()) };
  if (!files.photo) errors.photo = ["Pas foto wajib diunggah."];
  files.attachments.forEach((row, i) => {
    if (!row.type) errors[`attachments.${i}.type`] = ["Pilih jenis dokumen."];
    if (!row.file) errors[`attachments.${i}`] = ["Pilih berkas, atau hapus baris lampiran ini."];
  });
  if (filesTotalBytes(files) > LIMITS.filesTotalMaxBytes) {
    errors.attachments = [
      "Total ukuran semua berkas (pas foto, surat lamaran, dan lampiran) maksimal 5 MB. Hapus atau perkecil lampiran.",
    ];
  }
  return errors;
}

/** Hapus hanya error total ukuran (`attachments`), bukan error per baris `attachments.{i}`. */
function withoutTotalError(errors: FieldErrors): FieldErrors {
  if (!errors.attachments) return errors;
  const rest = { ...errors };
  delete rest.attachments;
  return rest;
}

function errorsForStep(errors: FieldErrors, step: number): FieldErrors {
  return Object.fromEntries(Object.entries(errors).filter(([k]) => stepForErrorKey(k) === step));
}

/** Langkah paling awal yang punya error (abaikan langkah 0 = pesan umum), atau null. */
function earliestErrorStep(errors: FieldErrors): number | null {
  const steps = Object.keys(errors)
    .map(stepForErrorKey)
    .filter((s) => s >= 1);
  return steps.length ? Math.min(...steps) : null;
}

/**
 * Fokuskan kontrol untuk sebuah elemen. Checkbox Base UI menaruh id di input tersembunyi
 * (aria-hidden), jadi fokus dialihkan ke span role="checkbox" di Field yang sama.
 */
function focusElement(el: HTMLElement | null) {
  if (!el) return false;
  const target =
    el.getAttribute("aria-hidden") === "true"
      ? el.closest<HTMLElement>("[data-slot=field]")?.querySelector<HTMLElement>("[role=checkbox]")
      : el;
  if (!target) return false;
  target.scrollIntoView({ block: "center" });
  target.focus({ preventScroll: true });
  return true;
}

type FocusRequest = { target: "heading" | "invalid" | "success" } | null;

export function ApplyForm({ jobSlug, jobTitle }: { jobSlug: string; jobTitle: string }) {
  const [state, dispatch, pending] = useActionState(submitSafely, initialState);

  // Semua isian hanya di state React (keputusan PM: tanpa sessionStorage).
  const [draft, setDraft] = useState(() => initialDraft(jobSlug));
  const [photo, setPhoto] = useState<PhotoValue | null>(null);
  const [coverLetter, setCoverLetter] = useState<File | null>(null);
  const [coverLetterRejected, setCoverLetterRejected] = useState(false);
  const [attachments, setAttachments] = useState<AttachmentRow[]>([]);
  const [noExperience, setNoExperience] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [step, setStep] = useState(1);
  const [reached, setReached] = useState(1);
  const [focusRequest, setFocusRequest] = useState<FocusRequest>(null);

  const rootRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const summaryRef = useRef<HTMLDivElement>(null);
  const successRef = useRef<HTMLHeadingElement>(null);

  function goTo(next: number, focus: "heading" | "invalid" = "heading") {
    setStep(next);
    setReached((r) => Math.max(r, next));
    setFocusRequest({ target: focus });
  }

  // Tanggapi hasil Server Action sekali per state baru (pola "adjust state while rendering").
  const [handledState, setHandledState] = useState(state);
  if (state !== handledState) {
    setHandledState(state);
    if (state.status === "error") {
      setErrors(state.fieldErrors);
      setFormError(state.formError);
      const first = earliestErrorStep(state.fieldErrors);
      if (first !== null) {
        setStep(first);
        setReached((r) => Math.max(r, first));
      }
      setFocusRequest({ target: "invalid" });
    } else if (state.status === "success") {
      // Lamaran tersimpan: buang isian (object URL pratinjau dicabut oleh PhotoPreview).
      setDraft(initialDraft(jobSlug));
      setPhoto(null);
      setCoverLetter(null);
      setCoverLetterRejected(false);
      setAttachments([]);
      setNoExperience(false);
      setErrors({});
      setFormError(null);
      setDirty(false);
      setFocusRequest({ target: "success" });
    }
  }

  // Peringatan saat menutup/memuat ulang halaman bila ada isian yang belum dikirim.
  useEffect(() => {
    if (!dirty || state.status === "success") return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = ""; // Browser lama butuh returnValue.
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [dirty, state.status]);

  // Pindahkan fokus setelah render: judul langkah, field pertama yang salah, atau layar sukses.
  useEffect(() => {
    if (!focusRequest) return;
    if (focusRequest.target === "success") {
      successRef.current?.focus();
      return;
    }
    if (focusRequest.target === "invalid") {
      const invalid = rootRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]') ?? null;
      if (focusElement(invalid)) return;
      if (summaryRef.current) {
        summaryRef.current.focus();
        return;
      }
    }
    headingRef.current?.focus();
  }, [focusRequest]);

  function set(key: string, value: unknown) {
    setDraft((d) => setIn(d, key.split("."), value));
    setErrors((e) => withoutErrors(e, key));
    setDirty(true);
  }

  const files: Files = { photo, coverLetter, attachments };

  function setFieldError(key: string, message: string | null) {
    setErrors((e) => (message ? { ...e, [key]: [message] } : withoutErrors(e, key)));
  }

  function onNext() {
    const current = errorsForStep(validateAll(draft, files), step);
    // Ganti error langkah ini dengan hasil validasi terbaru; error langkah lain (dari server) tetap.
    setErrors((prev) => ({
      ...Object.fromEntries(Object.entries(prev).filter(([k]) => stepForErrorKey(k) !== step)),
      ...current,
    }));
    if (Object.keys(current).length > 0) {
      setFocusRequest({ target: "invalid" });
      return;
    }
    goTo(step + 1);
  }

  /** Penunjuk langkah: langkah sebelumnya bebas; ringkasan hanya bila semua isian valid. */
  function onSelectStep(next: number) {
    if (next === REVIEW_STEP) {
      const all = validateAll(draft, files);
      const first = earliestErrorStep(all);
      if (first !== null) {
        setErrors(all);
        goTo(first, "invalid");
        return;
      }
    }
    goTo(next);
  }

  function onSubmitApplication() {
    if (pending) return;
    const all = validateAll(draft, files);
    const first = earliestErrorStep(all);
    if (first !== null || !photo) {
      setErrors(all);
      goTo(first ?? REVIEW_STEP, "invalid");
      return;
    }
    const formData = new FormData();
    formData.set("payload", JSON.stringify(buildPayload(draft)));
    formData.set("photo", photo.file);
    if (coverLetter) formData.set("cover_letter", coverLetter);
    // Pasangan jenis + berkas per baris, urutan sama dengan indeks error `attachments.{i}`.
    for (const row of attachments) {
      if (!row.type || !row.file) continue; // tidak terjadi: sudah ditolak validateAll
      formData.append("attachment_type", row.type);
      formData.append("attachment_file", row.file);
    }
    setFormError(null);
    startTransition(() => dispatch(formData));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Enter di dalam input = "Lanjut"; kirim lamaran hanya di langkah ringkasan.
    event.preventDefault();
    if (step === REVIEW_STEP) onSubmitApplication();
    else onNext();
  }

  if (state.status === "success") {
    return (
      <SuccessScreen
        headingRef={successRef}
        jobTitle={jobTitle}
        referenceCode={state.referenceCode}
        statusLabel={state.statusLabel}
      />
    );
  }

  const stepErrors = Object.entries(errorsForStep(errors, step));
  const generalError = formError ?? errorsForStep(errors, 0).job_slug?.join(" ") ?? null;
  const errorSteps = new Set(Object.keys(errors).map(stepForErrorKey));
  const stepProps = { draft, errors, set };

  return (
    <div ref={rootRef} className="flex flex-col gap-6" aria-busy={pending}>
      <StepIndicator
        titles={STEP_TITLES}
        current={step}
        reached={reached}
        errorSteps={errorSteps}
        onSelect={onSelectStep}
      />

      <div>
        <p className="text-sm font-semibold text-zs-orange-dark">
          Langkah {step} dari {LAST_STEP}
        </p>
        <h2 ref={headingRef} tabIndex={-1} className="mt-1 text-2xl outline-none">
          {STEP_TITLES[step - 1]}
        </h2>
        {step < REVIEW_STEP && (
          <p className="mt-2 text-sm text-muted-foreground">
            Kolom bertanda <RequiredMark /> wajib diisi.
          </p>
        )}
      </div>

      {generalError && (
        <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle className="font-semibold">Lamaran belum terkirim</AlertTitle>
          <AlertDescription className="text-destructive">
            {generalError} Isian Anda tetap tersimpan di halaman ini.
          </AlertDescription>
        </Alert>
      )}

      {stepErrors.length > 0 && (
        <div ref={summaryRef} tabIndex={-1} className="outline-none">
          <Alert variant="destructive" className="border-destructive/40 bg-destructive/5">
            <CircleAlertIcon aria-hidden="true" />
            <AlertTitle className="font-semibold">Periksa isian berikut</AlertTitle>
            <AlertDescription className="text-destructive">
              <ul className="mt-1 list-disc pl-5">
                {stepErrors.map(([key, messages]) => {
                  const label = labelForErrorKey(key);
                  return (
                    <li key={key}>
                      <a
                        href={`#${fieldId(key)}`}
                        className="font-semibold underline underline-offset-4"
                        onClick={(event) => {
                          if (focusElement(document.getElementById(fieldId(key)))) event.preventDefault();
                        }}
                      >
                        {label ?? "Isian"}
                      </a>
                      : {messages.join(" ")}
                    </li>
                  );
                })}
              </ul>
            </AlertDescription>
          </Alert>
        </div>
      )}

      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-8">
        {step === 1 && <StepPersonal {...stepProps} />}
        {step === 2 && <StepEducation {...stepProps} />}
        {step === 3 && (
          <StepExperience {...stepProps} noExperience={noExperience} onNoExperienceChange={setNoExperience} />
        )}
        {step === 4 && <StepSkills {...stepProps} />}
        {step === 5 && (
          <StepExtra
            {...stepProps}
            coverLetter={coverLetter}
            onCoverLetterChange={(file, error) => {
              setCoverLetter(file);
              setCoverLetterRejected(error !== null && file === null);
              setFieldError("cover_letter", error);
              setErrors(withoutTotalError); // total ukuran berubah
              setDirty(true);
            }}
            attachments={attachments}
            filesTotalBytes={filesTotalBytes(files)}
            onAttachmentsChange={(rows) => {
              setAttachments(rows);
              // Baris ditambah/dihapus menggeser indeks: buang semua error lampiran lama.
              if (rows.length !== attachments.length) setErrors((e) => withoutErrors(e, "attachments"));
              else setErrors(withoutTotalError);
              setDirty(true);
            }}
            onAttachmentError={setFieldError}
          />
        )}
        {step === 6 && (
          <StepPhoto
            {...stepProps}
            photo={photo}
            onPhotoChange={(value, error) => {
              setPhoto(value);
              setFieldError("photo", error);
              setErrors(withoutTotalError); // total ukuran berubah
              setDirty(true);
            }}
          />
        )}
        {step === REVIEW_STEP && (
          <StepReview
            draft={draft}
            photo={photo}
            coverLetter={coverLetter}
            coverLetterRejected={coverLetterRejected}
            attachments={attachments}
            noExperience={noExperience}
            onEdit={(s) => goTo(s)}
          />
        )}

        <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          {step > 1 ? (
            <Button
              variant="outline"
              size="lg"
              className="h-11 w-full px-5 sm:w-auto"
              disabled={pending}
              onClick={() => goTo(step - 1)}
            >
              <ArrowLeftIcon aria-hidden="true" />
              Kembali
            </Button>
          ) : (
            <span aria-hidden="true" />
          )}
          {step < REVIEW_STEP ? (
            <Button type="submit" size="lg" className="h-11 w-full px-6 sm:w-auto">
              Lanjut
              <ArrowRightIcon aria-hidden="true" />
            </Button>
          ) : (
            <Button type="submit" size="lg" disabled={pending} className="h-11 w-full px-6 sm:w-auto">
              {pending ? (
                <>
                  <Spinner aria-hidden="true" />
                  Mengirim lamaran...
                </>
              ) : (
                <>
                  <SendIcon aria-hidden="true" />
                  Kirim Lamaran
                </>
              )}
            </Button>
          )}
        </div>
        {pending && (
          <p role="status" className="sr-only">
            Mengirim lamaran, mohon tunggu.
          </p>
        )}
      </form>
    </div>
  );
}

function SuccessScreen({
  headingRef,
  jobTitle,
  referenceCode,
  statusLabel,
}: {
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  jobTitle: string;
  referenceCode: string;
  statusLabel: string;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-zs-green/15 text-zs-green-dark">
          <CircleCheckIcon aria-hidden="true" className="size-7" />
        </span>
        <h2 ref={headingRef} tabIndex={-1} className="text-2xl outline-none">
          Lamaran berhasil dikirim
        </h2>
        <p className="text-base">
          Terima kasih telah melamar posisi <strong>{jobTitle}</strong>.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-zs-green bg-zs-green/10 p-5 text-center">
        <p className="text-sm font-semibold">Kode lamaran Anda</p>
        <p className="font-mono text-3xl font-bold tracking-wider break-all text-zs-green-dark select-all sm:text-4xl">
          {referenceCode}
        </p>
        <p className="text-sm">
          Status: <span className="font-semibold">{statusLabel}</span>
        </p>
        <CopyCodeButton code={referenceCode} />
      </div>

      <Alert role="status" className="bg-muted">
        <InfoIcon aria-hidden="true" />
        <AlertTitle className="font-semibold">Simpan kode ini</AlertTitle>
        <AlertDescription className="text-foreground">
          Catat atau tangkap layar kode di atas. Kode ini tidak ditampilkan lagi setelah Anda meninggalkan halaman. Untuk
          mengecek status lamaran, Anda memerlukan kode ini dan email yang Anda pakai saat melamar.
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

function CopyCodeButton({ code }: { code: string }) {
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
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
