import { Suspense } from "react";
import Link from "next/link";
import { ArrowRightIcon, BriefcaseIcon, SearchIcon } from "lucide-react";
import { JobList } from "@/components/jobs/job-list";
import { JobListSkeleton } from "@/components/jobs/job-list-skeleton";
import { buttonVariants } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { getJobs } from "@/lib/career/client";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b bg-zs-gray-soft">
        {/* Bentuk dekoratif warna brand (tanpa gradien). */}
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-zs-green/10 sm:size-96"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 right-24 -z-10 hidden size-40 rounded-full bg-zs-orange/10 sm:block"
        />
        <Container className="py-16 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border bg-background px-3 py-1 font-heading text-xs font-semibold tracking-wide text-zs-orange-dark uppercase sm:text-sm">
            <span aria-hidden="true" className="size-2 rounded-full bg-zs-orange" />
            LAZ Zakat Sukses
          </p>
          <h1 className="mt-5 max-w-3xl text-4xl leading-tight tracking-tight sm:text-5xl">
            Karir di Zakat Sukses
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed sm:text-lg">
            Bergabunglah bersama kami menghadirkan kebaikan melalui pengelolaan
            zakat, infak, dan sedekah yang amanah dan profesional. Kerja Anda
            menjadi jalan manfaat bagi mustahik dan masyarakat luas.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link
              href="/lowongan"
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}
            >
              <BriefcaseIcon aria-hidden="true" />
              Lihat Lowongan
            </Link>
            <Link
              href="/status"
              className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5")}
            >
              <SearchIcon aria-hidden="true" />
              Cek Status Lamaran
            </Link>
          </div>
        </Container>
      </section>

      <section aria-labelledby="lowongan-terbaru">
        <Container className="py-12 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <h2 id="lowongan-terbaru" className="text-2xl sm:text-3xl">
              Lowongan terbaru
            </h2>
            <Link
              href="/lowongan"
              className={cn(
                buttonVariants({ variant: "ghost", size: "lg" }),
                "-mr-3 h-11 px-3 text-primary",
              )}
            >
              Semua lowongan
              <ArrowRightIcon aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-6 sm:mt-8">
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
      <Empty className="border bg-muted">
        <EmptyHeader>
          <EmptyMedia variant="icon" className="bg-background text-primary">
            <BriefcaseIcon aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle>Belum ada lowongan terbuka</EmptyTitle>
          <EmptyDescription>
            Pantau halaman ini secara berkala untuk kesempatan berikutnya.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return <JobList jobs={latest} headingLevel={3} />;
}
