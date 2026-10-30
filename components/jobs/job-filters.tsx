import { SearchIcon } from "lucide-react";
import { Card } from "@/components/ui/card";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export type JobFilterValues = { q: string; unit: string; tipe: string };

type JobFiltersProps = {
  values: JobFilterValues;
  units: string[];
  types: string[];
  onChange: (key: keyof JobFilterValues, value: string) => void;
};

/** Bilah filter daftar lowongan. Bertumpuk di HP, satu baris mulai md. */
export function JobFilters({ values, units, types, onChange }: JobFiltersProps) {
  return (
    <Card size="sm" className="px-4">
      <div role="search" aria-label="Filter lowongan" className="grid gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] md:items-end">
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-q" className="sr-only">
            Cari posisi
          </Label>
          {/* Garis fokus oranye dipindah dari <input> ke seluruh grup agar membungkus ikon. */}
          <InputGroup className="h-11 border-zs-text/60 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-solid has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-zs-orange">
            <InputGroupInput
              id="filter-q"
              type="search"
              placeholder="Cari posisi…"
              autoComplete="off"
              style={{ outline: "none" }}
              value={values.q}
              onChange={(e) => onChange("q", e.currentTarget.value)}
            />
            <InputGroupAddon>
              <SearchIcon aria-hidden="true" />
            </InputGroupAddon>
          </InputGroup>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-unit">Cabang</Label>
          <NativeSelect
            id="filter-unit"
            className="w-full"
            value={values.unit}
            onChange={(e) => onChange("unit", e.currentTarget.value)}
          >
            <NativeSelectOption value="">Semua cabang</NativeSelectOption>
            {units.map((u) => (
              <NativeSelectOption key={u} value={u}>
                {u}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="filter-tipe">Jenis kontrak</Label>
          <NativeSelect
            id="filter-tipe"
            className="w-full"
            value={values.tipe}
            onChange={(e) => onChange("tipe", e.currentTarget.value)}
          >
            <NativeSelectOption value="">Semua jenis</NativeSelectOption>
            {types.map((t) => (
              <NativeSelectOption key={t} value={t}>
                {t}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </div>
      </div>
    </Card>
  );
}
