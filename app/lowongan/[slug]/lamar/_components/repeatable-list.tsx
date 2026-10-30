"use client";

import type { ReactNode } from "react";
import { PlusIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field";

import type { FieldErrors } from "../validation";
import { errorId, fieldId } from "./fields";

/**
 * Daftar baris yang bisa ditambah/dihapus (pendidikan, pengalaman, dst.).
 * `listKey` = key array di payload, mis. "cv.education"; error tingkat daftar (mis. jumlah minimal)
 * tampil di bawah judul.
 */
export function RepeatableList<T>({
  listKey,
  title,
  itemLabel,
  description,
  items,
  min = 0,
  max,
  errors,
  onChange,
  createItem,
  renderItem,
  emptyText,
}: {
  listKey: string;
  title: string;
  /** Nama satu baris, mis. "Pendidikan" -> "Pendidikan #1". */
  itemLabel: string;
  description?: ReactNode;
  items: T[];
  min?: number;
  max: number;
  errors: FieldErrors;
  onChange: (items: T[]) => void;
  createItem: () => T;
  renderItem: (item: T, index: number, key: (field: string) => string) => ReactNode;
  emptyText?: string;
}) {
  const listError = errors[listKey]?.join(" ");
  const atMax = items.length >= max;

  return (
    <FieldSet aria-describedby={listError ? errorId(listKey) : undefined}>
      <FieldLegend className="mb-1 font-heading text-lg font-semibold text-zs-green-dark">{title}</FieldLegend>
      {description && <FieldDescription>{description}</FieldDescription>}
      <FieldError id={errorId(listKey)}>
        {listError && (
          <span id={fieldId(listKey)} tabIndex={-1} className="outline-none">
            {listError}
          </span>
        )}
      </FieldError>

      {items.length === 0 && emptyText && (
        <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">{emptyText}</p>
      )}

      {items.map((item, i) => {
        const label = `${itemLabel} #${i + 1}`;
        return (
          // Indeks sebagai key: baris tidak punya id, dan state lengkapnya ada di `items`.
          <section
            key={i}
            aria-label={label}
            className="flex flex-col gap-4 rounded-2xl p-4 ring-1 ring-zs-gray sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-base">{label}</h3>
              <Button
                variant="ghost"
                size="lg"
                className="h-11 px-3 text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={items.length <= min}
                onClick={() => onChange(items.filter((_, j) => j !== i))}
              >
                <Trash2Icon aria-hidden="true" />
                Hapus<span className="sr-only"> {label}</span>
              </Button>
            </div>
            <FieldGroup className="gap-4">{renderItem(item, i, (field) => `${listKey}.${i}.${field}`)}</FieldGroup>
          </section>
        );
      })}

      <div className="flex flex-col gap-1.5">
        <Button
          variant="outline"
          size="lg"
          className="h-11 self-start px-5"
          disabled={atMax}
          onClick={() => onChange([...items, createItem()])}
        >
          <PlusIcon aria-hidden="true" />
          Tambah {itemLabel.toLowerCase()}
        </Button>
        {atMax && <p className="text-sm text-muted-foreground">Maksimal {max} baris.</p>}
      </div>
    </FieldSet>
  );
}
