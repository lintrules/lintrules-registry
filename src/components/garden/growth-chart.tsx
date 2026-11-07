import { formatCount } from "./format-count";

const W = 600;
const H = 160;
const DAY_MS = 86_400_000;
const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });

// Cumulative installs as a line: everything planted before the window, plus each day in it.
export function GrowthChart({ start, counts, before }: { start: string; counts: readonly number[]; before: number }) {
  const totals = counts.reduce<number[]>((acc, c) => [...acc, (acc.at(-1) ?? before) + c], []);
  const last = totals.at(-1) ?? before;
  // The axis tops out at the smallest 1, 2 or 5 times a power of ten that holds the total.
  const step = 10 ** Math.floor(Math.log10(Math.max(last, 1)));
  const top = [1, 2, 5, 10].map((m) => m * step).find((v) => v >= last) ?? 10 * step;
  const line = totals.map((v, i) => `${((i / Math.max(1, totals.length - 1)) * W).toFixed(1)},${(H - (v / top) * H).toFixed(1)}`).join(" ");
  const first = Date.parse(start);
  const months = counts.flatMap((_, i) => {
    const at = new Date(first + i * DAY_MS);
    return at.getUTCDate() === 1 ? [{ label: monthLabel.format(at), left: (i / Math.max(1, counts.length - 1)) * 100 }] : [];
  });
  return (
    <div className="flex gap-2.5">
      <div aria-hidden="true" className="flex w-10 flex-col justify-between pb-5 text-right text-xs text-muted-foreground tabular-nums">
        <span>{formatCount(top)}</span>
        <span>{formatCount(top / 2)}</span>
        <span>0</span>
      </div>
      <div className="min-w-0 flex-1">
        <svg
          role="img"
          aria-label={`Installs grew from ${before.toLocaleString("en-US")} to ${last.toLocaleString("en-US")} over ${Math.round(counts.length / 7)} weeks`}
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="block h-40 w-full"
        >
          {[0.5, H / 2, H - 0.5].map((at) => (
            <line key={at} x1="0" x2={W} y1={at} y2={at} className="stroke-border" vectorEffect="non-scaling-stroke" />
          ))}
          <polygon points={`0,${H} ${line} ${W},${H}`} className="fill-accent" />
          <polyline points={line} className="fill-none stroke-primary" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div aria-hidden="true" className="relative mt-1.5 h-4 text-xs text-muted-foreground">
          {months.map((m) => (
            <span key={m.left} className="absolute -translate-x-1/2" style={{ left: `${m.left}%` }}>
              {m.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
