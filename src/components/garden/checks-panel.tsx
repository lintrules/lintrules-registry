import { Badge } from "~/components/ui/badge";

const LINTER_NAMES: Record<string, string> = { eslint: "ESLint", oxlint: "Oxlint" };

// What the registry ran when it listed this version: the rule's fixtures in each linter it targets.
export function ChecksPanel({ checks }: { checks: readonly { linter: string; passed: boolean }[] }) {
  return (
    <div className="border-t border-border pt-3.5">
      <h3 className="mb-2 text-xs font-bold text-muted-foreground">Checks</h3>
      {checks.length === 0 ? (
        <p className="text-sm text-muted-foreground">No linter results were recorded for this version.</p>
      ) : (
        <ul className="flex flex-col gap-2 text-sm">
          {checks.map((c) => (
            <li key={c.linter} className="flex justify-between gap-2">
              <span>{`Fixtures in ${LINTER_NAMES[c.linter] ?? c.linter}`}</span>
              <Badge variant={c.passed ? "pass" : "fail"}>{c.passed ? "pass" : "fail"}</Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
