"use client";

import { FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

import type { FieldErrors } from "../validation";
import { currentYear, yearRange } from "./draft";
import { errorId, fieldA11y, fieldId, Optional, RequiredMark } from "./fields";
import { LIMITS } from "@/lib/career/career-api";

const MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

/**
 * Bulan "YYYY-MM" dari dua dropdown (lebih konsisten di ponsel daripada <input type="month">).
 * Pilihan setengah jadi disimpan apa adanya (mis. "2021-") supaya validasi menandainya.
 * id dropdown bulan = fieldId(key), jadi error 422 pada key ini memfokuskan dropdown bulan.
 */
export function MonthInput({
  k,
  label,
  errors,
  required,
  value,
  onChange,
}: {
  k: string;
  label: string;
  errors: FieldErrors;
  required?: boolean;
  value: string | null | undefined;
  onChange: (value: string) => void;
}) {
  const [year = "", month = ""] = (value ?? "").split("-");
  const a = fieldA11y(k, errors);
  const update = (y: string, m: string) => onChange(y || m ? `${y}-${m}` : "");

  return (
    <FieldSet data-invalid={a.invalid} className="gap-2" aria-describedby={a.describedBy}>
      <FieldLegend variant="label" className="mb-1 flex gap-1 data-[variant=label]:text-sm">
        {label} {required ? <RequiredMark /> : <Optional />}
      </FieldLegend>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor={fieldId(k)} className="sr-only">
            {label}: bulan
          </FieldLabel>
          <NativeSelect
            id={fieldId(k)}
            value={month}
            onChange={(e) => update(year, e.currentTarget.value)}
            aria-invalid={a.invalid}
            aria-describedby={a.describedBy}
            className="w-full"
          >
            <NativeSelectOption value="">Bulan</NativeSelectOption>
            {MONTHS.map((name, i) => {
              const mm = String(i + 1).padStart(2, "0");
              return (
                <NativeSelectOption key={mm} value={mm}>
                  {name}
                </NativeSelectOption>
              );
            })}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-1">
          <FieldLabel htmlFor={`${fieldId(k)}-year`} className="sr-only">
            {label}: tahun
          </FieldLabel>
          <NativeSelect
            id={`${fieldId(k)}-year`}
            value={year}
            onChange={(e) => update(e.currentTarget.value, month)}
            aria-invalid={a.invalid}
            aria-describedby={a.describedBy}
            className="w-full"
          >
            <NativeSelectOption value="">Tahun</NativeSelectOption>
            {yearRange(currentYear(), LIMITS.minYear).map((y) => (
              <NativeSelectOption key={y} value={y}>
                {y}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
      <FieldError id={errorId(k)}>{a.error}</FieldError>
    </FieldSet>
  );
}
