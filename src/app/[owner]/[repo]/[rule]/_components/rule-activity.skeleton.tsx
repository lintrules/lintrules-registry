import { Card } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

export function RuleActivitySkeleton() {
  return (
    <section aria-busy="true" aria-label="Activity" className="flex flex-col gap-2.5">
      <Skeleton className="h-3 w-20" />
      <Card className="gap-3 p-4">
        <Skeleton className="h-3 w-48" />
        <Skeleton className="h-28 w-full" />
      </Card>
    </section>
  );
}
