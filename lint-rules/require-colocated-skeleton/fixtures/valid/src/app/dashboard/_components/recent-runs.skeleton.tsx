import { Skeleton } from "~/components/ui/skeleton";

export default function RecentRunsSkeleton() {
  return (
    <section>
      <Skeleton className="h-6 w-full" />
      <Skeleton className="h-6 w-full" />
    </section>
  );
}
