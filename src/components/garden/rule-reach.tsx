const HELPER_REACH: Record<string, string> = {
  comments: "reads the file's comments",
  typeOf: "asks TypeScript for types (ESLint only)",
  fileExists: "checks whether files near the linted one exist",
  filePath: "reads the linted file's path",
};

// "What it can touch", from what the rule ships: rule.yml matches syntax only; check.js runs in a
// sandbox with no I/O, and each helper it lists is one more thing it may ask the linter for.
export function RuleReach({ runsCheck, helperNames }: { runsCheck: boolean; helperNames: readonly string[] }) {
  const asks = helperNames.map((h) => HELPER_REACH[h] ?? `uses the ${h} helper`);
  return (
    <div className="border-t border-border pt-3.5">
      <h3 className="mb-2 text-xs font-bold text-muted-foreground">What it can touch</h3>
      <p className="text-sm">
        {runsCheck
          ? `Matches syntax, then runs check.js in a sandbox with no file system and no network, 1 s of CPU per file.${asks.length ? ` Through its helpers it ${asks.join(", ")}.` : ""}`
          : "Matches syntax in the file it lints. It ships no code, so it reads nothing else and has no network."}
      </p>
    </div>
  );
}
