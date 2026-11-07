import { PrefetchLink } from "~/components/prefetch-link";
import { cn } from "~/components/ui/utils";

const TABS = [
  { sort: "all", label: "All time" },
  { sort: "trending", label: "Trending" },
  { sort: "new", label: "New" },
] as const;

// Links, not buttons: each tab is a URL that works without JavaScript and can be shared.
export function SortTabs({ q, sort }: { q: string; sort: string }) {
  return (
    <nav aria-label="Sort" className="mt-3.5 mb-1.5 flex gap-4 font-mono text-sm">
      {TABS.map((t) => {
        const params = new URLSearchParams({ ...(q ? { q } : {}), ...(t.sort === "all" ? {} : { sort: t.sort }) });
        const current = t.sort === sort;
        return (
          <PrefetchLink
            key={t.sort}
            href={params.size ? `/?${params}` : "/"}
            scroll={false}
            aria-current={current ? "page" : undefined}
            className={cn(
              "border-b-2 py-1 no-underline",
              current ? "border-primary font-semibold text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            {t.label}
          </PrefetchLink>
        );
      })}
    </nav>
  );
}
