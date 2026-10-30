"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchXIcon, XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import type { JobSummary } from "@/lib/career/career-api";
import { JobFilters, type JobFilterValues } from "./job-filters";
import { JobList } from "./job-list";

const NO_FILTER: JobFilterValues = { q: "", unit: "", tipe: "" };
const SEARCH_DEBOUNCE_MS = 250;

type Props = { jobs: JobSummary[] };

function distinctSorted(values: (string | null)[]) {
  return [...new Set(values.filter((v): v is string => Boolean(v)))].sort((a, b) =>
    a.localeCompare(b, "id"),
  );
}

function toQuery(f: JobFilterValues) {
  const p = new URLSearchParams();
  if (f.q.trim()) p.set("q", f.q.trim());
  if (f.unit) p.set("unit", f.unit);
  if (f.tipe) p.set("tipe", f.tipe);
  return p.toString();
}

/**
 * Daftar lowongan + filter. Penyaringan murni di browser atas hasil getJobs()
 * yang sudah di-cache, jadi tidak ada panggilan HRIS tambahan.
 * Membaca useSearchParams: wajib dibungkus <Suspense> (lihat FilteredJobListFallback).
 */
export function FilteredJobList({ jobs }: Props) {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.toString();
  const units = distinctSorted(jobs.map((j) => j.unit));
  const types = distinctSorted(jobs.map((j) => j.contract_type));

  // Nilai di URL yang tidak ada di opsi diabaikan, agar <select> tidak "salah tampil".
  const fromUrl = (): JobFilterValues => {
    const unit = searchParams.get("unit") ?? "";
    const tipe = searchParams.get("tipe") ?? "";
    return {
      q: searchParams.get("q") ?? "",
      unit: units.includes(unit) ? unit : "",
      tipe: types.includes(tipe) ? tipe : "",
    };
  };

  const [filters, setFilters] = useState(fromUrl);
  // Query terakhir yang kita tulis sendiri; URL lain (mis. klik menu "Lowongan") = sumber baru.
  const [written, setWritten] = useState(urlQuery);
  const [seenQuery, setSeenQuery] = useState(urlQuery);
  if (urlQuery !== seenQuery) {
    setSeenQuery(urlQuery);
    if (urlQuery !== written) {
      setWritten(urlQuery);
      setFilters(fromUrl());
    }
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function writeUrl(next: JobFilterValues) {
    clearTimeout(timer.current);
    const query = toQuery(next);
    setWritten(query);
    // replaceState terintegrasi dengan router Next (useSearchParams ikut berubah) tanpa request ke server.
    window.history.replaceState(null, "", query ? `?${query}` : window.location.pathname);
  }

  function update(next: JobFilterValues, debounce = false) {
    setFilters(next);
    if (debounce) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => writeUrl(next), SEARCH_DEBOUNCE_MS);
    } else {
      writeUrl(next);
    }
  }

  return (
    <JobFilterResults
      jobs={jobs}
      units={units}
      types={types}
      filters={filters}
      onChange={(key, value) => update({ ...filters, [key]: value }, key === "q")}
      onReset={() => {
        update(NO_FILTER);
        // Tombol reset hilang setelah diklik; pindahkan fokus ke kolom cari.
        document.getElementById("filter-q")?.focus();
      }}
    />
  );
}

/** Fallback Suspense: daftar lengkap tanpa filter (ikut HTML prerender). */
export function FilteredJobListFallback({ jobs }: Props) {
  return (
    <JobFilterResults
      jobs={jobs}
      units={distinctSorted(jobs.map((j) => j.unit))}
      types={distinctSorted(jobs.map((j) => j.contract_type))}
      filters={NO_FILTER}
      onChange={() => {}}
      onReset={() => {}}
    />
  );
}

function JobFilterResults({
  jobs,
  units,
  types,
  filters,
  onChange,
  onReset,
}: Props & {
  units: string[];
  types: string[];
  filters: JobFilterValues;
  onChange: (key: keyof JobFilterValues, value: string) => void;
  onReset: () => void;
}) {
  const q = filters.q.trim().toLocaleLowerCase("id");
  const shown = jobs.filter(
    (j) =>
      (!q || `${j.title} ${j.unit ?? ""}`.toLocaleLowerCase("id").includes(q)) &&
      (!filters.unit || j.unit === filters.unit) &&
      (!filters.tipe || j.contract_type === filters.tipe),
  );
  const active = Boolean(q || filters.unit || filters.tipe);

  return (
    <>
      <JobFilters values={filters} units={units} types={types} onChange={onChange} />

      <div className="mt-4 mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:mb-5">
        <p aria-live="polite" className="text-sm font-medium text-muted-foreground">
          {active
            ? `Menampilkan ${shown.length} dari ${jobs.length} lowongan`
            : `${jobs.length} lowongan tersedia`}
        </p>
        {active && (
          <Button variant="ghost" size="lg" className="h-11 px-4" onClick={onReset}>
            <XIcon aria-hidden="true" />
            Reset filter
          </Button>
        )}
      </div>

      {shown.length > 0 ? (
        <JobList jobs={shown} />
      ) : (
        <Empty className="border bg-muted">
          <EmptyHeader>
            <EmptyMedia variant="icon" className="bg-background text-primary">
              <SearchXIcon aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle>Tidak ada lowongan yang cocok</EmptyTitle>
            <EmptyDescription>
              Coba kata kunci lain atau ubah pilihan cabang dan jenis kontrak.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button variant="outline" size="lg" className="h-11 px-5" onClick={onReset}>
              Reset filter
            </Button>
          </EmptyContent>
        </Empty>
      )}
    </>
  );
}
