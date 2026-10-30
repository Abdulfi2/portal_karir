import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** Placeholder saat daftar lowongan dimuat. Bentuknya meniru JobCard. */
export function JobListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul aria-hidden="true" className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <Card className="h-full gap-4">
            <CardHeader className="gap-3">
              <Skeleton className="h-6 w-24 bg-zs-gray motion-reduce:animate-none" />
              <Skeleton className="h-6 w-4/5 bg-zs-gray motion-reduce:animate-none" />
            </CardHeader>
            <CardContent className="flex flex-col gap-2.5">
              <Skeleton className="h-4 w-2/3 bg-zs-gray motion-reduce:animate-none" />
              <Skeleton className="h-4 w-1/2 bg-zs-gray motion-reduce:animate-none" />
              <Skeleton className="h-4 w-3/5 bg-zs-gray motion-reduce:animate-none" />
            </CardContent>
            <CardFooter className="mt-auto border-t">
              <Skeleton className="h-4 w-24 bg-zs-gray motion-reduce:animate-none" />
            </CardFooter>
          </Card>
        </li>
      ))}
    </ul>
  );
}
