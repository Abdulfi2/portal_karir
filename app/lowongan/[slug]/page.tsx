import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeftIcon, InfoIcon, SendIcon, UsersIcon } from "lucide-react";
import { EmploymentBadge } from "@/components/jobs/employment-badge";
import { isClosed, todayInJakarta } from "@/components/jobs/format";
import { JobMeta } from "@/components/jobs/job-meta";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { getJob } from "@/lib/career/client";
import { cn } from "@/lib/utils";

// Tanpa generateStaticParams: slug adalah runtime data, jadi halaman ini dirender
// per request. Batas <Suspense> disediakan oleh ./loading.tsx (Cache Components).
// getJob() tetap di-cache ("use cache"), jadi API tidak dipanggil tiap request.
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) return { title: "Lowongan tidak ditemukan" };
  return {
    title: job.title,
    description: `${job.title} (${job.department}, ${job.location}) di LAZ Zakat Sukses.`,
  };
}

export default async function LowonganDetailPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();

  // Status "ditutup" bergantung pada tanggal hari ini, jadi wajib dihitung saat request.
  await connection();
  const closed = isClosed(job.closesAt, todayInJakarta(new Date()));
  const paragraphs = job.description.split(/\n{2,}/).filter(Boolean);

  return (
    <Container className="py-10 sm:py-14">
      <Link
        href="/lowongan"
        className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "-ml-3 h-11 px-3")}
      >
        <ArrowLeftIcon aria-hidden="true" />
        Semua lowongan
      </Link>

      <article className="mt-4 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start lg:gap-10">
        <header className="border-b pb-6 lg:col-span-2">
          <EmploymentBadge type={job.employmentType} />
          <h1 className="mt-3 text-3xl tracking-tight sm:text-4xl">{job.title}</h1>
        </header>

        <div className="flex min-w-0 flex-col gap-10">
          <section aria-labelledby="deskripsi">
            <SectionHeading id="deskripsi">Deskripsi pekerjaan</SectionHeading>
            <div className="mt-4 flex max-w-prose flex-col gap-4 text-base leading-relaxed sm:text-lg">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>

          {job.responsibilities.length > 0 && (
            <section aria-labelledby="tanggung-jawab">
              <SectionHeading id="tanggung-jawab">Tanggung jawab</SectionHeading>
              <BulletList items={job.responsibilities} />
            </section>
          )}

          {job.requirements.length > 0 && (
            <section aria-labelledby="kualifikasi">
              <SectionHeading id="kualifikasi">Kualifikasi</SectionHeading>
              <BulletList items={job.requirements} />
            </section>
          )}
        </div>

        <aside aria-label="Ringkasan lowongan" className="lg:sticky lg:top-6">
          <Card>
            <CardHeader className="border-b">
              <CardTitle>
                <h2 className="text-lg">Ringkasan</h2>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <JobMeta
                department={job.department}
                location={job.location}
                closesAt={job.closesAt}
              />
              <p className="flex items-center gap-2.5 text-sm">
                <UsersIcon aria-hidden="true" className="size-4 shrink-0 text-zs-orange-dark" />
                <span>
                  Kebutuhan:{" "}
                  <strong className="font-semibold">{job.quota} orang</strong>
                </span>
              </p>
            </CardContent>
            <CardFooter>
              {closed ? (
                <Alert role="status" className="bg-muted">
                  <InfoIcon aria-hidden="true" />
                  <AlertTitle className="font-semibold">Pendaftaran sudah ditutup</AlertTitle>
                  <AlertDescription>
                    Batas lamaran untuk posisi ini sudah lewat. Lihat lowongan
                    lain yang masih dibuka.
                  </AlertDescription>
                </Alert>
              ) : (
                <Link
                  href={`/lowongan/${job.slug}/lamar`}
                  className={cn(buttonVariants({ size: "lg" }), "h-11 w-full px-5")}
                >
                  <SendIcon aria-hidden="true" />
                  Lamar Sekarang
                </Link>
              )}
            </CardFooter>
          </Card>
        </aside>
      </article>
    </Container>
  );
}

function SectionHeading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="text-xl sm:text-2xl">
      {children}
      <span aria-hidden="true" className="mt-2 block h-0.5 w-10 rounded-full bg-zs-orange" />
    </h2>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 flex max-w-prose list-disc flex-col gap-2.5 pl-6 text-base leading-relaxed marker:text-zs-green sm:text-lg">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
