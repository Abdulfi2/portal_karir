import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { BriefcaseIcon, SearchIcon } from "lucide-react";
import {
  FilteredJobList,
  FilteredJobListFallback,
} from "@/components/jobs/filtered-job-list";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getJobs } from "@/lib/career/client";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Lowongan",
  description: "Daftar lowongan kerja terbuka di LAZ Zakat Sukses.",
};

export default async function LowonganPage() {
  // getJobs() di-cache ("use cache" + cacheLife minutes), jadi ikut di-prerender.
  // Error dilempar ke app/lowongan/error.tsx.
  const jobs = await getJobs();

  return (
    <Container className="py-12 sm:py-16">
      <header className="max-w-2xl">
        <h1 className="text-3xl tracking-tight sm:text-4xl">Lowongan Terbuka</h1>
        <p className="mt-3 text-base leading-relaxed sm:text-lg">
          Pilih posisi yang sesuai, baca detailnya, lalu kirim lamaran Anda.
        </p>
      </header>

      <div className="mt-8 sm:mt-10">
        {jobs.length === 0 ? (
          <Empty className="border bg-muted">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="bg-background text-primary">
                <BriefcaseIcon aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Belum ada lowongan terbuka</EmptyTitle>
              <EmptyDescription>
                Saat ini belum ada posisi yang dibuka. Silakan kembali lagi nanti.
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link
                href="/status"
                className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}
              >
                <SearchIcon aria-hidden="true" />
                Cek Status Lamaran
              </Link>
            </EmptyContent>
          </Empty>
        ) : (
          // Filter berjalan di browser atas data yang sama (tanpa panggilan HRIS tambahan).
          // useSearchParams di dalamnya butuh Suspense agar shell tetap di-prerender;
          // fallback = daftar lengkap tanpa filter.
          <Suspense fallback={<FilteredJobListFallback jobs={jobs} />}>
            <FilteredJobList jobs={jobs} />
          </Suspense>
        )}
      </div>
    </Container>
  );
}
