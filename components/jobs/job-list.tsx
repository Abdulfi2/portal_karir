import type { JobListItem } from "@/lib/career/types";
import { JobCard } from "./job-card";

type JobListProps = {
  jobs: JobListItem[];
  headingLevel?: 2 | 3;
};

export function JobList({ jobs, headingLevel }: JobListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {jobs.map((job) => (
        <li key={job.slug}>
          <JobCard job={job} headingLevel={headingLevel} />
        </li>
      ))}
    </ul>
  );
}
