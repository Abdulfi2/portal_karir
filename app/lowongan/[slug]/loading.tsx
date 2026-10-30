import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";

const bar = "bg-zs-gray motion-reduce:animate-none";

export default function Loading() {
  return (
    <Container className="py-10 sm:py-14" aria-busy="true">
      <p role="status" className="sr-only">
        Memuat...
      </p>
      <div aria-hidden="true">
        <Skeleton className={`${bar} h-11 w-40`} />
        <div className="mt-6 flex flex-col gap-3">
          <Skeleton className={`${bar} h-6 w-28`} />
          <Skeleton className={`${bar} h-10 w-3/4`} />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="flex flex-col gap-4">
            <Skeleton className={`${bar} h-40 w-full max-w-prose`} />
            <Skeleton className={`${bar} h-32 w-full max-w-prose`} />
          </div>
          <Skeleton className={`${bar} h-64 w-full`} />
        </div>
      </div>
    </Container>
  );
}
