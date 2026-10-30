/** Placeholder saat daftar lowongan dimuat. */
export function JobListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <ul
      aria-hidden="true"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: count }, (_, i) => (
        <li
          key={i}
          className="h-52 animate-pulse rounded-lg border border-zs-gray bg-zs-gray-soft motion-reduce:animate-none"
        />
      ))}
    </ul>
  );
}
