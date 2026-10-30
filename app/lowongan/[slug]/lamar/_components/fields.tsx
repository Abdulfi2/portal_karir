"use client";

import type { ComponentProps, ReactNode } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";

import type { FieldErrors } from "../validation";

/** id elemen untuk key error: "cv.education.0.level" -> "lamar-cv-education-0-level". */
export const fieldId = (key: string) => `lamar-${key.replace(/\./g, "-")}`;
export const errorId = (key: string) => `${fieldId(key)}-error`;
export const hintId = (key: string) => `${fieldId(key)}-hint`;

export function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-zs-orange-dark">
      *
    </span>
  );
}

export function Optional() {
  return <span className="font-normal text-muted-foreground">(opsional)</span>;
}

/** Atribut aksesibilitas untuk satu field. */
export function fieldA11y(key: string, errors: FieldErrors, hasHint = false) {
  const error = errors[key]?.join(" ");
  return {
    error,
    invalid: error ? true : undefined,
    describedBy: [hasHint && hintId(key), error && errorId(key)].filter(Boolean).join(" ") || undefined,
  };
}

interface BaseProps {
  k: string;
  label: ReactNode;
  errors: FieldErrors;
  required?: boolean;
  hint?: ReactNode;
  className?: string;
}

function FieldShell({
  k,
  label,
  required,
  hint,
  error,
  className,
  children,
}: Omit<BaseProps, "errors"> & { error?: string; children: ReactNode }) {
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={fieldId(k)} className="gap-1">
        {label} {required ? <RequiredMark /> : <Optional />}
      </FieldLabel>
      {children}
      {hint && <FieldDescription id={hintId(k)}>{hint}</FieldDescription>}
      <FieldError id={errorId(k)}>{error}</FieldError>
    </Field>
  );
}

type InputProps = Omit<ComponentProps<"input">, "value" | "onChange" | "id">;

export function TextField({
  k,
  label,
  errors,
  required,
  hint,
  className,
  value,
  onChange,
  ...input
}: BaseProps & InputProps & { value: string | null | undefined; onChange: (value: string) => void }) {
  const a = fieldA11y(k, errors, Boolean(hint));
  return (
    <FieldShell k={k} label={label} required={required} hint={hint} error={a.error} className={className}>
      <Input
        {...input}
        id={fieldId(k)}
        required={required}
        value={value ?? ""}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={a.invalid}
        aria-describedby={a.describedBy}
      />
    </FieldShell>
  );
}

export function TextareaField({
  k,
  label,
  errors,
  required,
  hint,
  className,
  value,
  onChange,
  maxLength,
  rows = 3,
}: BaseProps & {
  value: string | null | undefined;
  onChange: (value: string) => void;
  maxLength?: number;
  rows?: number;
}) {
  const a = fieldA11y(k, errors, Boolean(hint));
  return (
    <FieldShell k={k} label={label} required={required} hint={hint} error={a.error} className={className}>
      <Textarea
        id={fieldId(k)}
        required={required}
        rows={rows}
        maxLength={maxLength}
        value={value ?? ""}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={a.invalid}
        aria-describedby={a.describedBy}
        className="min-h-24"
      />
    </FieldShell>
  );
}

export function SelectField({
  k,
  label,
  errors,
  required,
  hint,
  className,
  value,
  onChange,
  options,
  placeholder = "Pilih...",
}: BaseProps & {
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  options: ReadonlyArray<readonly [value: string | number, label: string]>;
  placeholder?: string;
}) {
  const a = fieldA11y(k, errors, Boolean(hint));
  return (
    <FieldShell k={k} label={label} required={required} hint={hint} error={a.error} className={className}>
      <NativeSelect
        id={fieldId(k)}
        required={required}
        value={value ?? ""}
        onChange={(e) => onChange(e.currentTarget.value)}
        aria-invalid={a.invalid}
        aria-describedby={a.describedBy}
        className="w-full"
      >
        <NativeSelectOption value="">{placeholder}</NativeSelectOption>
        {options.map(([v, l]) => (
          <NativeSelectOption key={v} value={v}>
            {l}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </FieldShell>
  );
}

/** Pilihan tahun; "" -> null. */
export function YearField({
  years,
  value,
  onChange,
  ...props
}: BaseProps & { years: number[]; value: number | null | undefined; onChange: (value: number | null) => void }) {
  return (
    <SelectField
      {...props}
      value={value}
      onChange={(v) => onChange(v === "" ? null : Number(v))}
      options={years.map((y) => [y, String(y)] as const)}
      placeholder="Pilih tahun"
    />
  );
}

/** Checkbox Base UI. id ada di input tersembunyi, aria-* di span role="checkbox". */
export function CheckboxField({
  k,
  label,
  errors,
  checked,
  onChange,
  required,
  hint,
}: Omit<BaseProps, "className"> & { checked: boolean; onChange: (checked: boolean) => void }) {
  const a = fieldA11y(k, errors, Boolean(hint));
  return (
    <Field orientation="horizontal" data-invalid={a.invalid}>
      <Checkbox
        id={fieldId(k)}
        checked={checked}
        onCheckedChange={(c) => onChange(c === true)}
        required={required}
        aria-invalid={a.invalid}
        aria-describedby={a.describedBy}
        className="mt-0.5"
      />
      <FieldContent>
        <FieldLabel htmlFor={fieldId(k)} className="block font-normal leading-relaxed">
          {label} {required && <RequiredMark />}
        </FieldLabel>
        {hint && <FieldDescription id={hintId(k)}>{hint}</FieldDescription>}
        <FieldError id={errorId(k)}>{a.error}</FieldError>
      </FieldContent>
    </Field>
  );
}
