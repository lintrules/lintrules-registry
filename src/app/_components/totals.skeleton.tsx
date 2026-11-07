import { Card } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

export function TotalsSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-3 sm:grid-cols-3">
      {["week", "rules", "gardeners"].map((k) => (
        <Card key={k} className="flex-row items-center gap-3.5 p-4">
          <Skeleton className="size-11" />
          <span className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-3 w-32" />
          </span>
        </Card>
      ))}
    </div>
  );
}
