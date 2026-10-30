import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { Alert, Button, Card, Container } from "@/components/ui";
import { getJob } from "@/lib/career/client";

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
        className="inline-flex min-h-11 items-center text-sm font-semibold text-zs-green-dark underline-offset-4 hover:underline"
      >
        <span aria-hidden="true">&larr;&nbsp;</span>Kembali ke detail lowongan
      </Link>
      <p className="mt-4 text-sm font-semibold uppercase tracking-wide">Formulir lamaran</p>
      <h1 className="mt-1 text-3xl sm:text-4xl">{job.title}</h1>
      <p className="mt-2">
        {job.department} &middot; {job.location}
      </p>

      <div className="mt-8">
        {closed ? (
          <Card>
            <Alert variant="info" title="Lowongan sudah ditutup">
              Pendaftaran untuk posisi ini berakhir pada {formatDate(job.closesAt!)}. Lamaran baru tidak dapat
              diterima.
            </Alert>
            <Button href="/lowongan" className="mt-6">
              Lihat Lowongan Lain
            </Button>
          </Card>
        ) : (
          <Card>
            <ApplyForm jobSlug={job.slug} jobTitle={job.title} />
          </Card>
        )}
      </div>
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
    <div aria-busy="true" aria-live="polite" className="animate-pulse motion-reduce:animate-none">
      <span className="sr-only">Memuat formulir lamaran...</span>
      <div className="h-4 w-40 rounded bg-zs-gray" />
      <div className="mt-6 h-9 w-3/4 rounded bg-zs-gray" />
      <div className="mt-3 h-4 w-1/2 rounded bg-zs-gray" />
      <div className="mt-8 h-96 rounded-lg bg-zs-gray-soft" />
    </div>
  );
}
