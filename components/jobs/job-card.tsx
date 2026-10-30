import Link from "next/link";
import { ArrowRightIcon } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { JobSummary } from "@/lib/career/career-api";
import { EmploymentBadge } from "./employment-badge";
import { JobMeta } from "./job-meta";

type JobCardProps = {
  job: JobSummary;
  /** Tingkat judul kartu, mengikuti struktur heading halaman. */
  headingLevel?: 2 | 3;
};

/** Kartu lowongan. Seluruh kartu dapat diklik lewat tautan pada judul (stretched link). */
export function JobCard({ job, headingLevel = 2 }: JobCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  // Di daftar, description sudah dipotong HRIS (±300 karakter) atau string kosong.
  const excerpt = job.description?.trim();
  return (
    <Card className="group relative h-full gap-4 transition-[box-shadow,translate] duration-200 hover:-translate-y-0.5 hover:shadow-md hover:ring-zs-green/60 focus-within:shadow-md focus-within:ring-zs-green/60 motion-reduce:hover:translate-y-0">
      <CardHeader className="gap-3">
        <EmploymentBadge contractType={job.contract_type} />
        <Heading className="text-lg leading-snug sm:text-xl">
          <Link
            href={`/lowongan/${job.slug}`}
            className="rounded-sm after:absolute after:inset-0 group-hover:underline group-hover:decoration-zs-orange group-hover:decoration-2 group-hover:underline-offset-4"
          >
            {job.title}
          </Link>
        </Heading>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {excerpt && (
          <p className="line-clamp-3 text-sm leading-relaxed">{excerpt}</p>
        )}
        <JobMeta unit={job.unit} closeDate={job.close_date} />
      </CardContent>
      <CardFooter className="mt-auto border-t">
        <p
          aria-hidden="true"
          className="flex items-center gap-1.5 font-heading text-sm font-semibold text-primary"
        >
          Lihat detail
          <ArrowRightIcon className="size-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </p>
      </CardFooter>
    </Card>
  );
}
