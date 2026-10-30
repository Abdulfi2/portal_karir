import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ArrowLeftIcon, InfoIcon } from "lucide-react";

import { EmploymentBadge } from "@/components/jobs/employment-badge";
import { JobMeta } from "@/components/jobs/job-meta";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { getJob } from "@/lib/career/client";
import { cn } from "@/lib/utils";

import { ApplyForm } from "./apply-form";
import { isJobClosed } from "./shared";

export const metadata: Metadata = {
  title: "Kirim Lamaran",
  robots: { index: false },
};

export default function ApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Container className="max-w-3xl py-10 sm:py-14">
      <Suspense fallback={<ApplySkeleton />}>
        {params.then(({ slug }) => (
          <ApplyContent slug={slug} />
        ))}
      </Suspense>
    </Container>
  );
}

async function ApplyContent({ slug }: { slug: string }) {
  const job = await getJob(slug);
  if (!job) notFound();
  // Status tutup bergantung pada tanggal hari ini, jadi dihitung per request.
  await connection();
  const closed = isJobClosed(job.closesAt);

  return (
    <>
      <Link
        href={`/lowongan/${job.slug}`}
        className="-ml-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-zs-green-dark underline-offset-4 hover:underline"
      >
        <ArrowLeftIcon aria-hidden="true" className="size-4" />
        Kembali ke detail lowongan
      </Link>
      <h1 className="mt-4 text-3xl sm:text-4xl">Formulir lamaran</h1>
      <p className="mt-2 text-muted-foreground">Lengkapi data di bawah ini untuk melamar posisi berikut.</p>

      <Card className="mt-6 bg-zs-gray-soft shadow-none ring-zs-gray">
        <CardHeader>
          <CardTitle>
            <h2 className="text-xl">{job.title}</h2>
          </CardTitle>
          <CardAction>
            <EmploymentBadge type={job.employmentType} />
          </CardAction>
        </CardHeader>
        <CardContent>
          <JobMeta department={job.department} location={job.location} closesAt={job.closesAt} />
        </CardContent>
      </Card>

      <Card className="mt-6 sm:[--card-spacing:--spacing(8)]">
        <CardContent>
          {closed ? (
            <div className="flex flex-col gap-6">
              <Alert role="status" className="bg-muted">
                <InfoIcon aria-hidden="true" />
                <AlertTitle className="font-semibold">Lowongan sudah ditutup</AlertTitle>
                <AlertDescription className="text-foreground">
                  Pendaftaran untuk posisi ini berakhir pada {formatDate(job.closesAt!)}. Lamaran baru tidak dapat
                  diterima.
                </AlertDescription>
              </Alert>
              <Link href="/lowongan" className={cn(buttonVariants({ size: "lg" }), "h-11 self-start px-5")}>
                Lihat Lowongan Lain
              </Link>
            </div>
          ) : (
            <ApplyForm jobSlug={job.slug} jobTitle={job.title} />
          )}
        </CardContent>
      </Card>
    </>
  );
}

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" }).format(
    new Date(`${isoDate.slice(0, 10)}T00:00:00+07:00`),
  );
}

function ApplySkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Memuat formulir lamaran...</span>
      <Skeleton className="h-4 w-40 bg-zs-gray" />
      <Skeleton className="mt-6 h-9 w-2/3 bg-zs-gray" />
      <Skeleton className="mt-3 h-4 w-1/2 bg-zs-gray" />
      <Skeleton className="mt-6 h-32 bg-zs-gray-soft" />
      <Skeleton className="mt-6 h-96 bg-zs-gray-soft" />
    </div>
  );
}
