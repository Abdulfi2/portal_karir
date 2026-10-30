import { JobListSkeleton } from "@/components/jobs/job-list-skeleton";
import { Container } from "@/components/ui";

export default function Loading() {
  return (
    <Container className="py-12 sm:py-16">
      <p role="status" className="sr-only">
        Memuat daftar lowongan...
      </p>
      <div
        aria-hidden="true"
        className="h-10 w-64 max-w-full animate-pulse rounded-md bg-zs-gray-soft motion-reduce:animate-none"
      />
      <div className="mt-11">
        <JobListSkeleton count={6} />
      </div>
    </Container>
  );
}
