import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => (statSync(join(dir, name)).isDirectory() ? walk(join(dir, name)) : [join(dir, name)]));

// The linters don't read CSS, so the one-stylesheet rule lives here: tokens and base styles
// go in globals.css, everything else is Tailwind classes on shadcn components.
it("keeps every stylesheet in src/styles/globals.css", () => {
  const sheets = walk(join(ROOT, "src"))
    .filter((f) => /\.(css|scss|sass|less)$/.test(f))
    .map((f) => relative(ROOT, f).split(sep).join("/"));
  expect(sheets.filter((f) => f !== "src/styles/globals.css")).toEqual([]);
});
