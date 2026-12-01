"use client";

import { FileTextIcon, UploadIcon } from "lucide-react";

import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { ATTACHMENT_TYPE_LABELS, LIMITS, type AttachmentType } from "@/lib/career/career-api";
import { cn } from "@/lib/utils";

import type { FieldErrors } from "../validation";
import { formatBytes } from "./draft";
import { errorId, fieldA11y, fieldId, hintId, RequiredMark, SelectField } from "./fields";
import { RepeatableList } from "./repeatable-list";

/** Satu baris lampiran tambahan (kontrak 1.1). Berkas hanya di state React, tidak di payload JSON. */
export interface AttachmentRow {
  type: AttachmentType | "";
  file: File | null;
}

const TYPE_OPTIONS = Object.entries(ATTACHMENT_TYPE_LABELS) as Array<[AttachmentType, string]>;
const ACCEPT = "application/pdf,image/jpeg,image/png";

/** Cek cepat di browser (jenis dari MIME/ekstensi); isi berkas dicek ulang di server. */
function isAllowedFile(file: File): boolean {
  if (["application/pdf", "image/jpeg", "image/png"].includes(file.type)) return true;
  return /\.(pdf|jpe?g|png)$/i.test(file.name);
}

export function AttachmentsInput({
  rows,
  errors,
  totalBytes,
  onChange,
  onRowError,
}: {
  rows: AttachmentRow[];
  errors: FieldErrors;
  /** Ukuran semua berkas yang terpilih (pas foto + surat lamaran + lampiran). */
  totalBytes: number;
  onChange: (rows: AttachmentRow[]) => void;
  onRowError: (key: string, message: string | null) => void;
}) {
  const maxLabel = formatBytes(LIMITS.attachmentMaxBytes);
  const totalLabel = formatBytes(LIMITS.filesTotalMaxBytes);
  const update = (i: number, patch: Partial<AttachmentRow>) =>
    onChange(rows.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  return (
    <div className="flex flex-col gap-2">
      <RepeatableList<AttachmentRow>
        listKey="attachments"
        title="Lampiran tambahan"
        itemLabel="Lampiran"
        description={`Opsional, maksimal ${LIMITS.attachmentMaxCount} berkas: CV, sertifikat, transkrip nilai, atau dokumen lain yang diminta lowongan. Format PDF, JPG, atau PNG, maksimal ${maxLabel} per berkas. KTP tidak perlu diunggah; HRD akan memintanya bila diperlukan.`}
        items={rows}
        max={LIMITS.attachmentMaxCount}
        errors={errors}
        onChange={onChange}
        createItem={() => ({ type: "", file: null })}
        renderItem={(row, i) => (
          <div className="grid gap-4 sm:grid-cols-[minmax(0,14rem)_1fr]">
            <SelectField
              k={`attachments.${i}.type`}
              label="Jenis dokumen"
              required
              errors={errors}
              placeholder="Pilih jenis..."
              value={row.type}
              options={TYPE_OPTIONS}
              onChange={(v) => {
                update(i, { type: v as AttachmentType | "" });
                onRowError(`attachments.${i}.type`, null);
              }}
            />
            <AttachmentFile
              k={`attachments.${i}`}
              file={row.file}
              errors={errors}
              onSelect={(file) => {
                // Pilihan baru yang ditolak tidak membuang berkas yang sudah diterima sebelumnya.
                if (!isAllowedFile(file)) return onRowError(`attachments.${i}`, "Lampiran harus berupa PDF, JPG, atau PNG.");
                if (file.size > LIMITS.attachmentMaxBytes) {
                  return onRowError(`attachments.${i}`, `Ukuran lampiran maksimal ${maxLabel}.`);
                }
                update(i, { file });
                onRowError(`attachments.${i}`, null);
              }}
            />
          </div>
        )}
      />
      <p
        className={cn(
          "text-sm",
          totalBytes > LIMITS.filesTotalMaxBytes ? "font-semibold text-destructive" : "text-muted-foreground",
        )}
      >
        Total semua berkas (pas foto, surat lamaran, dan lampiran): {totalBytes > 0 ? formatBytes(totalBytes) : "0 KB"} dari
        maksimal {totalLabel}.
      </p>
    </div>
  );
}

function AttachmentFile({
  k,
  file,
  errors,
  onSelect,
}: {
  k: string;
  file: File | null;
  errors: FieldErrors;
  onSelect: (file: File) => void;
}) {
  const a = fieldA11y(k, errors, true);
  return (
    <Field data-invalid={a.invalid}>
      <FieldLabel htmlFor={fieldId(k)} className="gap-1">
        Berkas <RequiredMark />
      </FieldLabel>
      {/* Input native transparan menutupi kotak; nama berkas diambil dari state, bukan dari input. */}
      <div
        className={cn(
          "relative flex min-h-11 items-center gap-3 rounded-xl border-2 border-dashed px-3 py-2 transition-colors duration-200",
          "border-muted-foreground/50 bg-muted/60 hover:border-zs-green hover:bg-zs-green/5",
          "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
          file && "border-solid border-zs-green bg-zs-green/5",
          a.invalid && "border-destructive bg-destructive/5 hover:border-destructive",
        )}
      >
        <span aria-hidden="true" className={a.invalid ? "text-destructive" : "text-zs-green-dark"}>
          {file ? <FileTextIcon className="size-5" /> : <UploadIcon className="size-5" />}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">
          {file ? (
            <>
              <span className="font-semibold">{file.name}</span>
              <span className="text-muted-foreground"> &middot; {formatBytes(file.size)}</span>
            </>
          ) : (
            <span className="text-muted-foreground">Pilih atau seret berkas ke sini</span>
          )}
        </span>
        <input
          id={fieldId(k)}
          type="file"
          accept={ACCEPT}
          onChange={(e) => {
            const selected = e.currentTarget.files?.[0];
            // Kosongkan supaya memilih berkas yang sama lagi tetap memicu onChange.
            e.currentTarget.value = "";
            if (selected) onSelect(selected);
          }}
          aria-invalid={a.invalid}
          aria-describedby={a.describedBy}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      <FieldDescription id={hintId(k)}>
        {file ? `Terpilih: ${file.name} (${formatBytes(file.size)}). Klik untuk mengganti.` : "PDF, JPG, atau PNG."}
      </FieldDescription>
      <FieldError id={errorId(k)}>{a.error}</FieldError>
    </Field>
  );
}
