import { Skeleton } from "~/components/ui/skeleton";

export function RuleBoardSkeleton() {
  return (
    <div aria-busy="true" className="border-t border-border">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b border-border px-2 py-3.5">
          <Skeleton className="h-3 w-5" />
          <span className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-3.5 w-48 max-w-full" />
            <Skeleton className="h-3 w-32" />
          </span>
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  );
}
