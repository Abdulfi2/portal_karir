import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { EmploymentBadge } from "@/components/jobs/employment-badge";
import { isClosed, todayInJakarta } from "@/components/jobs/format";
import { JobMeta } from "@/components/jobs/job-meta";
import { Alert, Button, Card, Container } from "@/components/ui";
import { getJob } from "@/lib/career/client";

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
      <Button href="/lowongan" variant="ghost" className="-ml-5">
        &larr; Semua lowongan
      </Button>

      <article className="mt-4 grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
        <header className="lg:col-span-2">
          <EmploymentBadge type={job.employmentType} />
          <h1 className="mt-3 text-3xl sm:text-4xl">{job.title}</h1>
        </header>

        <div className="flex min-w-0 flex-col gap-8">
          <section aria-labelledby="deskripsi">
            <h2 id="deskripsi" className="text-2xl">
              Deskripsi pekerjaan
            </h2>
            <div className="mt-3 flex max-w-prose flex-col gap-3 text-lg">
              {paragraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </section>

          {job.responsibilities.length > 0 && (
            <section aria-labelledby="tanggung-jawab">
              <h2 id="tanggung-jawab" className="text-2xl">
                Tanggung jawab
              </h2>
              <BulletList items={job.responsibilities} />
            </section>
          )}

          {job.requirements.length > 0 && (
            <section aria-labelledby="kualifikasi">
              <h2 id="kualifikasi" className="text-2xl">
                Kualifikasi
              </h2>
              <BulletList items={job.requirements} />
            </section>
          )}
        </div>

        <aside aria-label="Ringkasan lowongan" className="lg:sticky lg:top-6">
          <Card className="flex flex-col gap-5">
            <JobMeta
              department={job.department}
              location={job.location}
              closesAt={job.closesAt}
            />
            <p>
              Kebutuhan:{" "}
              <strong className="font-semibold">{job.quota} orang</strong>
            </p>
            {closed ? (
              <Alert title="Pendaftaran sudah ditutup">
                Batas lamaran untuk posisi ini sudah lewat. Lihat lowongan lain
                yang masih dibuka.
              </Alert>
            ) : (
              <Button href={`/lowongan/${job.slug}/lamar`} className="w-full">
                Lamar Sekarang
              </Button>
            )}
          </Card>
        </aside>
      </article>
    </Container>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 flex max-w-prose list-disc flex-col gap-2 pl-6 text-lg marker:text-zs-green">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
