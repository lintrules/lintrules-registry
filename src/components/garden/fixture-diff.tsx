import { Card } from "~/components/ui/card";
import { cn } from "~/components/ui/utils";

type Line = { text: string; flagged: boolean };

function CodePanel({ title, note, lines, tone }: { title: string; note: string; lines: readonly Line[]; tone: "weed" | "sprout" }) {
  return (
    <Card className="min-w-0 gap-0 overflow-hidden p-0 font-mono text-sm">
      <div className="flex justify-between gap-2 border-b border-border px-3 py-1.5 text-xs text-muted-foreground">
        <span className="truncate">{title}</span>
        <span className="shrink-0">{note}</span>
      </div>
      <pre className="overflow-x-auto py-2.5">
        <span className="block min-w-max">
          {lines.map((l, i) => (
          <code
            key={i}
            className={cn(
              "block px-3",
              l.flagged && tone === "weed" && "bg-weed text-ink underline decoration-weed-line decoration-wavy underline-offset-4",
              l.flagged && tone === "sprout" && "bg-sprout text-ink",
            )}
          >
            {l.text || " "}
          </code>
        ))}
        </span>
      </pre>
    </Card>
  );
}

// "Weeds it pulls": the rule's first invalid fixture, the lines it must report, and what autofix leaves.
export function FixtureDiff({ path, weeds, before, after }: { path: string; weeds: number; before: readonly Line[]; after: readonly Line[] | null }) {
  return (
    <div className={cn("grid gap-3", after && "md:grid-cols-2")}>
      <CodePanel title={path} note={`${weeds} ${weeds === 1 ? "weed" : "weeds"}`} lines={before} tone="weed" />
      {after ? <CodePanel title="after autofix" note="clean" lines={after} tone="sprout" /> : null}
    </div>
  );
}
