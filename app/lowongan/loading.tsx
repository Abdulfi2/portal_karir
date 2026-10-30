import { JobListSkeleton } from "@/components/jobs/job-list-skeleton";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <Container className="py-12 sm:py-16" aria-busy="true">
      <p role="status" className="sr-only">
        Memuat daftar lowongan...
      </p>
      <div aria-hidden="true" className="flex max-w-2xl flex-col gap-3">
        <Skeleton className="h-10 w-64 max-w-full bg-zs-gray motion-reduce:animate-none" />
        <Skeleton className="h-6 w-full max-w-lg bg-zs-gray motion-reduce:animate-none" />
      </div>
      <div className="mt-8 sm:mt-10">
        {/* Bilah filter (bertumpuk di HP, satu baris mulai md). */}
        <Skeleton
          aria-hidden="true"
          className="mb-4 h-60 rounded-2xl bg-zs-gray motion-reduce:animate-none md:h-24"
        />
        <Skeleton
          aria-hidden="true"
          className="mb-4 h-5 w-36 bg-zs-gray motion-reduce:animate-none sm:mb-5"
        />
        <JobListSkeleton count={6} />
      </div>
    </Container>
  );
}
