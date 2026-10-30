import { Container } from "@/components/ui";

const bar = "animate-pulse rounded-md bg-zs-gray-soft motion-reduce:animate-none";

export default function Loading() {
  return (
    <Container className="py-10 sm:py-14">
      <p role="status" className="sr-only">
        Memuat...
      </p>
      <div aria-hidden="true" className="mt-15 flex flex-col gap-4">
        <div className={`${bar} h-6 w-28`} />
        <div className={`${bar} h-10 w-3/4`} />
        <div className={`${bar} mt-6 h-40 w-full max-w-prose`} />
        <div className={`${bar} h-32 w-full max-w-prose`} />
      </div>
    </Container>
  );
}
