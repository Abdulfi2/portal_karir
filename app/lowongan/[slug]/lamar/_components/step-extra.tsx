"use client";

import { useRef } from "react";
import { FileTextIcon, Trash2Icon, UploadIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { LIMITS, type ReferenceItem } from "@/lib/career/career-api";
import { cn } from "@/lib/utils";

import { AttachmentsInput, type AttachmentRow } from "./attachments-input";
import { emptyReference, formatBytes, type StepProps } from "./draft";
import { errorId, fieldA11y, fieldId, hintId, Optional, TextField } from "./fields";
import { RepeatableList } from "./repeatable-list";

const salaryFormat = new Intl.NumberFormat("id-ID");

export function StepExtra({
  draft,
  errors,
  set,
  coverLetter,
  onCoverLetterChange,
  attachments,
  filesTotalBytes,
  onAttachmentsChange,
  onAttachmentError,
}: StepProps & {
  coverLetter: File | null;
  /** `error` = pesan validasi klien (ukuran/jenis), null bila berkas valid atau dihapus. */
  onCoverLetterChange: (file: File | null, error: string | null) => void;
  attachments: AttachmentRow[];
  filesTotalBytes: number;
  onAttachmentsChange: (rows: AttachmentRow[]) => void;
  onAttachmentError: (key: string, message: string | null) => void;
}) {
  const salary = draft.cv.expected_salary;

  return (
    <div className="flex flex-col gap-10">
      <FieldGroup>
        <div className="grid gap-6 sm:grid-cols-2">
          <TextField
            k="cv.expected_salary"
            label="Gaji yang diharapkan"
            errors={errors}
            inputMode="numeric"
            placeholder="5.000.000"
            hint="Rupiah per bulan."
            value={salary == null ? "" : salaryFormat.format(salary)}
            onChange={(v) => {
              const digits = v.replace(/\D/g, "").slice(0, 10);
              set("cv.expected_salary", digits === "" ? null : Number(digits));
            }}
          />
          <TextField
            k="cv.available_from"
            label="Siap bekerja mulai"
            errors={errors}
            type="date"
            value={draft.cv.available_from}
            onChange={(v) => set("cv.available_from", v)}
          />
        </div>
        <CoverLetterInput file={coverLetter} errors={errors} onChange={onCoverLetterChange} />
      </FieldGroup>

      <AttachmentsInput
        rows={attachments}
        errors={errors}
        totalBytes={filesTotalBytes}
        onChange={onAttachmentsChange}
        onRowError={onAttachmentError}
      />

      <RepeatableList<ReferenceItem>
        listKey="cv.references"
        title="Referensi"
        itemLabel="Referensi"
        description="Opsional, maksimal 3. HRD mungkin menghubungi nomor ini, jadi mintalah izin orangnya lebih dulu."
        items={draft.cv.references ?? []}
        max={LIMITS.references.max}
        errors={errors}
        onChange={(items) => set("cv.references", items)}
        createItem={emptyReference}
        renderItem={(item, _i, key) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              k={key("name")}
              label="Nama"
              required
              errors={errors}
              maxLength={LIMITS.references.name}
              value={item.name}
              onChange={(v) => set(key("name"), v)}
            />
            <TextField
              k={key("relationship")}
              label="Hubungan"
              required
              errors={errors}
              placeholder="Atasan langsung"
              maxLength={LIMITS.references.relationship}
              value={item.relationship}
              onChange={(v) => set(key("relationship"), v)}
            />
            <TextField
              k={key("organization")}
              label="Instansi"
              errors={errors}
              maxLength={LIMITS.references.organization}
              value={item.organization}
              onChange={(v) => set(key("organization"), v)}
            />
            <TextField
              k={key("phone")}
              label="No. HP"
              required
              errors={errors}
              type="tel"
              inputMode="tel"
              maxLength={LIMITS.phone}
              value={item.phone}
              onChange={(v) => set(key("phone"), v)}
            />
          </div>
        )}
      />
    </div>
  );
}

function CoverLetterInput({
  file,
  errors,
  onChange,
}: {
  file: File | null;
  errors: StepProps["errors"];
  onChange: (file: File | null, error: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const key = "cover_letter";
  const a = fieldA11y(key, errors, true);
  const maxLabel = formatBytes(LIMITS.coverLetterMaxBytes);

  function onSelect(selected: File | undefined) {
    if (!selected) return;
    const isPdf = selected.type === "application/pdf" || selected.name.toLowerCase().endsWith(".pdf");
    // Pilihan baru yang ditolak tidak membuang PDF yang sudah diterima sebelumnya.
    if (!isPdf) return onChange(file, "Surat lamaran harus berupa PDF.");
    if (selected.size > LIMITS.coverLetterMaxBytes) {
      return onChange(file, `Ukuran surat lamaran maksimal ${maxLabel}. Simpan ulang PDF dengan ukuran lebih kecil.`);
    }
    onChange(selected, null);
  }

  function onRemove() {
    if (inputRef.current) inputRef.current.value = "";
    onChange(null, null);
  }

  return (
    <Field data-invalid={a.invalid}>
      <FieldLabel htmlFor={fieldId(key)} className="gap-1">
        Surat lamaran <Optional />
      </FieldLabel>
      {/* Input file native transparan menutupi kotak: klik dan seret-lepas tetap bawaan browser. */}
      <div
        className={cn(
          "relative flex items-center gap-4 rounded-2xl border-2 border-dashed p-4 transition-colors duration-200",
          "border-muted-foreground/50 bg-muted/60 hover:border-zs-green hover:bg-zs-green/5",
          "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
          file && "border-solid border-zs-green bg-zs-green/5",
          a.invalid && "border-destructive bg-destructive/5 hover:border-destructive",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-xl bg-background",
            a.invalid ? "text-destructive" : "text-zs-green-dark",
          )}
        >
          {file ? <FileTextIcon className="size-5" /> : <UploadIcon className="size-5" />}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5 text-sm">
          {file ? (
            <>
              <span className="truncate font-semibold text-foreground">{file.name}</span>
              <span className="text-muted-foreground">{formatBytes(file.size)} &middot; Klik untuk mengganti</span>
            </>
          ) : (
            <>
              <span className="font-semibold text-foreground">Pilih berkas PDF</span>
              <span className="text-muted-foreground">Klik atau seret berkas ke sini</span>
            </>
          )}
        </span>
        <input
          ref={inputRef}
          id={fieldId(key)}
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => onSelect(e.currentTarget.files?.[0])}
          aria-invalid={a.invalid}
          aria-describedby={a.describedBy}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      {file && (
        // Dibungkus div: Field vertikal memaksa anak langsung w-full.
        <div>
          <Button variant="outline" size="lg" className="h-11 px-4" onClick={onRemove}>
            <Trash2Icon aria-hidden="true" />
            Hapus berkas<span className="sr-only"> {file.name}</span>
          </Button>
        </div>
      )}
      <FieldDescription id={hintId(key)}>
        Format PDF, maksimal {maxLabel}.{file && ` Terpilih: ${file.name} (${formatBytes(file.size)}).`}
      </FieldDescription>
      <FieldError id={errorId(key)}>{a.error}</FieldError>
    </Field>
  );
}
