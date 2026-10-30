import type { Metadata } from "next";
import { JobList } from "@/components/jobs/job-list";
import { Button, Container, EmptyState } from "@/components/ui";
import { getJobs } from "@/lib/career/client";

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
      <h1 className="text-3xl sm:text-4xl">Lowongan Terbuka</h1>
      <p className="mt-3 max-w-prose text-lg">
        Pilih posisi yang sesuai, baca detailnya, lalu kirim lamaran Anda.
      </p>

      <div className="mt-8">
        {jobs.length === 0 ? (
          <EmptyState
            title="Belum ada lowongan terbuka"
            description="Saat ini belum ada posisi yang dibuka. Silakan kembali lagi nanti."
            action={
              <Button href="/status" variant="secondary">
                Cek Status Lamaran
              </Button>
            }
          />
        ) : (
          <>
            <p className="mb-4 text-base">
              {jobs.length} lowongan tersedia
            </p>
            <JobList jobs={jobs} />
          </>
        )}
      </div>
    </Container>
  );
}
