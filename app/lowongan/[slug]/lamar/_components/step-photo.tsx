"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import { CameraIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { LIMITS } from "@/lib/career/career-api";
import { cn } from "@/lib/utils";

import { PRIVACY_POLICY_URL } from "../shared";
import { compressPhoto, PHOTO_INPUT_MAX_BYTES, PhotoError } from "./compress-photo";
import { formatBytes, type StepProps } from "./draft";
import { CheckboxField, errorId, fieldA11y, fieldId, hintId, RequiredMark } from "./fields";

export interface PhotoValue {
  file: File;
  originalSize: number;
}

/**
 * Pratinjau berkas lokal. Object URL dibuat di effect dan dicabut saat cleanup, jadi dibuat ulang
 * bila komponen ditampilkan lagi (mis. route disembunyikan lalu dibuka kembali oleh <Activity>).
 */
export function PhotoPreview({ file, alt, ...props }: { file: File; alt: string } & ComponentProps<"img">) {
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (ref.current) ref.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  // Pratinjau blob lokal; next/image tidak dipakai untuk object URL.
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={ref} alt={alt} {...props} />;
}

const PHOTO_ERROR_MESSAGES: Record<PhotoError["reason"], string> = {
  "too-large": `Ukuran berkas foto maksimal ${formatBytes(PHOTO_INPUT_MAX_BYTES)}. Pilih foto lain.`,
  "not-image": "Berkas ini bukan foto JPG/PNG yang valid.",
  unsupported:
    'Foto tidak bisa dibuka di browser ini (mis. format HEIC dari iPhone). Pilih foto JPG atau PNG, atau atur kamera ke format "Paling Kompatibel".',
  failed: "Foto gagal diproses (mungkin rusak atau terlalu besar untuk perangkat ini). Coba pilih foto lain.",
};

export function StepPhoto({
  draft,
  errors,
  set,
  photo,
  onPhotoChange,
}: StepProps & {
  photo: PhotoValue | null;
  onPhotoChange: (photo: PhotoValue | null, error: string | null) => void;
}) {
  return (
    <FieldGroup className="gap-8">
      <PhotoInput photo={photo} errors={errors} onChange={onPhotoChange} />

      <CheckboxField
        k="willing_other_position"
        label="Saya bersedia dipertimbangkan untuk posisi lain yang sesuai."
        errors={errors}
        checked={draft.willing_other_position}
        onChange={(c) => set("willing_other_position", c)}
      />

      <CheckboxField
        k="consent"
        required
        errors={errors}
        checked={draft.consent}
        onChange={(c) => set("consent", c)}
        label={
          <>
            Saya menyetujui LAZ Zakat Sukses memproses data pribadi saya (identitas, kontak, riwayat pendidikan dan
            pekerjaan, foto, serta berkas lamaran) hanya untuk keperluan rekrutmen, sesuai UU No. 27 Tahun 2022 tentang
            Pelindungan Data Pribadi.
            {PRIVACY_POLICY_URL && (
              <>
                {" "}
                Baca{" "}
                <a
                  href={PRIVACY_POLICY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-zs-green-dark underline underline-offset-4"
                >
                  kebijakan privasi<span className="sr-only"> (membuka tab baru)</span>
                </a>
                .
              </>
            )}
          </>
        }
      />
    </FieldGroup>
  );
}

function PhotoInput({
  photo,
  errors,
  onChange,
}: {
  photo: PhotoValue | null;
  errors: StepProps["errors"];
  onChange: (photo: PhotoValue | null, error: string | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [processing, setProcessing] = useState(false);
  const key = "photo";
  const a = fieldA11y(key, errors, true);

  async function onSelect(selected: File | undefined) {
    if (!selected) return;
    setProcessing(true);
    try {
      const file = await compressPhoto(selected, LIMITS.photoMaxBytes);
      onChange({ file, originalSize: selected.size }, null);
    } catch (err) {
      // Foto sebelumnya yang sudah valid tetap dipakai; hanya pesan error yang ditampilkan.
      onChange(photo, err instanceof PhotoError ? PHOTO_ERROR_MESSAGES[err.reason] : PHOTO_ERROR_MESSAGES.failed);
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onRemove() {
    onChange(null, null);
  }

  return (
    <Field data-invalid={a.invalid}>
      <FieldLabel htmlFor={fieldId(key)} className="gap-1">
        Pas foto <RequiredMark />
      </FieldLabel>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          className={cn(
            "relative flex aspect-[3/4] w-36 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed",
            "border-muted-foreground/50 bg-muted/60 transition-colors duration-200 hover:border-zs-green",
            "has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring",
            photo && "border-solid border-zs-green",
            a.invalid && "border-destructive bg-destructive/5",
          )}
          aria-busy={processing}
        >
          {processing ? (
            <Spinner aria-hidden="true" className="size-6 text-zs-green-dark" />
          ) : photo ? (
            <PhotoPreview file={photo.file} alt="Pratinjau pas foto" className="size-full object-cover" />
          ) : (
            <CameraIcon aria-hidden="true" className="size-8 text-zs-green-dark" />
          )}
          <input
            ref={inputRef}
            id={fieldId(key)}
            type="file"
            accept="image/*"
            disabled={processing}
            onChange={(e) => onSelect(e.currentTarget.files?.[0])}
            aria-invalid={a.invalid}
            aria-describedby={a.describedBy}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
        <div className="flex flex-col gap-3 text-sm">
          <p role="status" className="text-muted-foreground">
            {processing
              ? "Memproses foto..."
              : photo
                ? `Foto siap: ${formatBytes(photo.file.size)} (asli ${formatBytes(photo.originalSize)}). Klik foto untuk mengganti.`
                : "Klik kotak untuk memilih foto."}
          </p>
          {photo && !processing && (
            <div>
              <Button variant="outline" size="lg" className="h-11 px-4" onClick={onRemove}>
                <Trash2Icon aria-hidden="true" />
                Hapus foto
              </Button>
            </div>
          )}
        </div>
      </div>
      <FieldDescription id={hintId(key)}>
        Foto formal terbaru, wajah terlihat jelas, sebaiknya tegak (3:4). Foto dari kamera ponsel otomatis diperkecil
        menjadi JPEG maksimal {formatBytes(LIMITS.photoMaxBytes)}.
      </FieldDescription>
      <FieldError id={errorId(key)}>{a.error}</FieldError>
    </Field>
  );
}
