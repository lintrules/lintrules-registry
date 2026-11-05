import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));

// Every command bin.ts registers has an e2e file whose header covers it, and every header says which OSes it runs on.
it("covers every CLI command with an e2e test on Linux and Windows", () => {
  const bin = readFileSync(join(ROOT, "packages/cli/src/bin.ts"), "utf8");
  const commands = [...bin.matchAll(/cliInput\.command\(cli, "([a-z-]+)/g)].map((m) => m[1]!).sort();
  const headers = walk(join(ROOT, "e2e")).filter((f) => f.endsWith(".e2e.test.ts")).map((f) => readFileSync(f, "utf8"));
  const covered = headers.flatMap((h) => [...(/covers: \[([^\]]*)\]/.exec(h)?.[1] ?? "").matchAll(/"command:([a-z-]+)"/g)].map((m) => m[1]!));
  expect(commands.filter((c) => !covered.includes(c))).toEqual([]);
  for (const h of headers) expect(h).toMatch(/os: \["linux", "windows"\]/);
});
