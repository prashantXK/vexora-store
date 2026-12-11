import { Skeleton } from "@/components/ui/skeleton";

/** Route-level loading state — keeps layout stable while pages stream. */
export default function Loading() {
  return (
    <div className="container-v py-10 sm:py-14">
      <Skeleton className="h-8 w-40" />
      <Skeleton className="mt-4 h-14 w-full max-w-2xl" />
      <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/5]" />
        ))}
      </div>
    </div>
  );
}
