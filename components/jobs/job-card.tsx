import Link from "next/link";
import { Card } from "@/components/ui/card";
import type { JobListItem } from "@/lib/career/types";
import { EmploymentBadge } from "./employment-badge";
import { JobMeta } from "./job-meta";

type JobCardProps = {
  job: JobListItem;
  /** Tingkat judul kartu, mengikuti struktur heading halaman. */
  headingLevel?: 2 | 3;
};

/** Kartu lowongan. Seluruh kartu dapat diklik lewat tautan pada judul (stretched link). */
export function JobCard({ job, headingLevel = 2 }: JobCardProps) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <Card className="relative flex h-full flex-col gap-4 transition-shadow duration-200 focus-within:shadow-md hover:border-zs-green hover:shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <Heading className="text-xl leading-snug">
          <Link
            href={`/lowongan/${job.slug}`}
            className="after:absolute after:inset-0 after:rounded-lg hover:underline hover:decoration-zs-orange hover:decoration-2 hover:underline-offset-4"
          >
            {job.title}
          </Link>
        </Heading>
        <EmploymentBadge type={job.employmentType} />
      </div>
      <JobMeta
        department={job.department}
        location={job.location}
        closesAt={job.closesAt}
      />
      <p
        aria-hidden="true"
        className="mt-auto font-heading font-semibold text-zs-green-dark"
      >
        Lihat detail <span className="inline-block">&rarr;</span>
      </p>
    </Card>
  );
}
