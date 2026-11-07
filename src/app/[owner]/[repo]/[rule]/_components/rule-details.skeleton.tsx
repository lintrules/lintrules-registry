import { Skeleton } from "~/components/ui/skeleton";

export function RuleDetailsSkeleton() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <Skeleton className="h-3 w-56 max-w-full" />
      <Skeleton className="h-10 w-72 max-w-full" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <div className="mt-4 flex flex-wrap gap-8">
        <div className="flex min-w-0 flex-1 basis-96 flex-col gap-4">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
        <div className="flex flex-1 basis-64 flex-col gap-3">
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}
