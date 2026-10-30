import { Suspense } from "react";
import { JobList } from "@/components/jobs/job-list";
import { JobListSkeleton } from "@/components/jobs/job-list-skeleton";
import { Button, Container, EmptyState } from "@/components/ui";
import { getJobs } from "@/lib/career/client";

export default function Home() {
  return (
    <>
      <section className="border-b border-zs-gray bg-zs-gray-soft">
        <Container className="py-16 sm:py-24">
          <p className="font-heading text-sm font-semibold tracking-wide text-zs-orange-dark uppercase">
            LAZ Zakat Sukses
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl">Karir di Zakat Sukses</h1>
          <p className="mt-4 max-w-prose text-lg">
            Bergabunglah bersama kami menghadirkan kebaikan melalui pengelolaan
            zakat, infak, dan sedekah yang amanah dan profesional. Kerja Anda
            menjadi jalan manfaat bagi mustahik dan masyarakat luas.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/lowongan">Lihat Lowongan</Button>
            <Button href="/status" variant="secondary">
              Cek Status Lamaran
            </Button>
          </div>
        </Container>
      </section>

      <section aria-labelledby="lowongan-terbaru">
        <Container className="py-12 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="lowongan-terbaru" className="text-2xl sm:text-3xl">
              Lowongan terbaru
            </h2>
            <Button href="/lowongan" variant="ghost">
              Semua lowongan
            </Button>
          </div>
          <div className="mt-6">
            <Suspense fallback={<JobListSkeleton />}>
              <LatestJobs />
            </Suspense>
          </div>
        </Container>
      </section>
    </>
  );
}

async function LatestJobs() {
  // Tidak di-try/catch: error saat prerender harus menggagalkan build, dan saat
  // revalidasi di background Next.js tetap menyajikan konten lama yang valid.
  const jobs = await getJobs();
  const latest = [...jobs]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .slice(0, 3);

  if (latest.length === 0) {
    return (
      <EmptyState
        title="Belum ada lowongan terbuka"
        description="Pantau halaman ini secara berkala untuk kesempatan berikutnya."
      />
    );
  }

  return <JobList jobs={latest} headingLevel={3} />;
}
