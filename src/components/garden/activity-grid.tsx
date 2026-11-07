import { cn } from "~/components/ui/utils";

const LEVELS = ["bg-grow-0", "bg-grow-1", "bg-grow-2", "bg-grow-3", "bg-grow-4"] as const;
const DAY_MS = 86_400_000;
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

// Plants per day as a contribution grid, one column per week. It scrolls inside its box on a phone.
export function ActivityGrid({ start, counts }: { start: string; counts: readonly number[] }) {
  const max = Math.max(1, ...counts);
  const first = Date.parse(start);
  const weeks = Array.from({ length: Math.ceil(counts.length / 7) }, (_, w) => counts.slice(w * 7, w * 7 + 7));
  return (
    <div className="overflow-x-auto">
      <div role="img" aria-label={`Installs per day over the last ${weeks.length} weeks, darker green is more`} className="flex min-w-max gap-1">
        {weeks.map((days, w) => (
          <div key={w} className="flex flex-col gap-1">
            {days.map((count, d) => (
              <span
                key={d}
                title={`${count.toLocaleString("en-US")} ${count === 1 ? "install" : "installs"} on ${dayLabel.format(first + (w * 7 + d) * DAY_MS)}`}
                className={cn("block size-3 rounded-sm", LEVELS[count === 0 ? 0 : Math.min(4, Math.ceil((count / max) * 4))])}
              />
            ))}
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-2.5 flex items-center justify-end gap-1 text-xs text-muted-foreground">
        <span className="mr-1">Fewer</span>
        {LEVELS.map((l) => (
          <span key={l} className={cn("block size-3 rounded-sm", l)} />
        ))}
        <span className="ml-1">More</span>
      </div>
    </div>
  );
}
