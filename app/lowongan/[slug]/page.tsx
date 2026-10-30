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
import type { JobQualifications } from "@/lib/career/career-api";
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
    description: `${job.title}${job.unit ? ` (${job.unit})` : ""} di LAZ Zakat Sukses.`,
  };
}

export default async function LowonganDetailPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();

  // Status "ditutup" bergantung pada tanggal hari ini, jadi wajib dihitung saat request.
  await connection();
  const closed = isClosed(job.close_date, todayInJakarta(new Date()));
  // Teks biasa dari HRIS (bukan HTML): paragraf dipisah baris kosong,
  // persyaratan satu per baris.
  const paragraphs = (job.description ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
  const requirements = (job.requirements ?? "")
    .split("\n")
    .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
  const qualifications = qualificationRows(job.qualifications);
  const hasDetails = paragraphs.length + requirements.length + qualifications.length > 0;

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
          <EmploymentBadge contractType={job.contract_type} />
          <h1 className="mt-3 text-3xl tracking-tight sm:text-4xl">{job.title}</h1>
        </header>

        <div className="flex min-w-0 flex-col gap-10">
          {paragraphs.length > 0 && (
            <section aria-labelledby="deskripsi">
              <SectionHeading id="deskripsi">Deskripsi pekerjaan</SectionHeading>
              <div className="mt-4 flex max-w-prose flex-col gap-4 text-base leading-relaxed whitespace-pre-line sm:text-lg">
                {paragraphs.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            </section>
          )}

          {qualifications.length > 0 && (
            <section aria-labelledby="kualifikasi">
              <SectionHeading id="kualifikasi">Kualifikasi</SectionHeading>
              <Card className="mt-4 max-w-prose">
                <CardContent>
                  <dl className="flex flex-col gap-4">
                    {qualifications.map(({ label, value }) => (
                      <div key={label} className="grid gap-1 sm:grid-cols-[8rem_1fr] sm:gap-6">
                        <dt className="font-heading text-sm font-semibold text-muted-foreground sm:text-base">
                          {label}
                        </dt>
                        <dd className="text-base leading-relaxed whitespace-pre-line">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </CardContent>
              </Card>
            </section>
          )}

          {requirements.length > 0 && (
            <section aria-labelledby="persyaratan">
              <SectionHeading id="persyaratan">Persyaratan</SectionHeading>
              <BulletList items={requirements} />
            </section>
          )}

          {!hasDetails && (
            <p className="max-w-prose text-base leading-relaxed text-muted-foreground">
              Rincian lowongan belum tersedia. Lihat ringkasan lowongan untuk
              informasi unit dan batas lamaran.
            </p>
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
              <JobMeta unit={job.unit} closeDate={job.close_date} />
              <p className="flex items-center gap-2.5 text-sm">
                <UsersIcon aria-hidden="true" className="size-4 shrink-0 text-zs-orange-dark" />
                <span>
                  Kebutuhan:{" "}
                  <strong className="font-semibold">{job.headcount} orang</strong>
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

const QUALIFICATION_LABELS: Record<keyof JobQualifications, string> = {
  education: "Pendidikan",
  age: "Usia",
  experience: "Pengalaman",
  skills: "Keahlian",
};

/** Hanya isian yang terisi; objek null atau isian null dilewati. */
function qualificationRows(q: JobQualifications | null) {
  if (!q) return [];
  return (Object.keys(QUALIFICATION_LABELS) as (keyof JobQualifications)[]).flatMap((key) => {
    const value = q[key]?.trim();
    return value ? [{ label: QUALIFICATION_LABELS[key], value }] : [];
  });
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
