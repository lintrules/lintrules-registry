import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(ROOT, file), "utf8");

// AGENTS.md's table is the list agents read; this keeps it equal to what the linters enforce.
const rows = read("AGENTS.md").split("## Enforced rules")[1]!.split("\n## ")[0]!.split("\n").filter((l) => l.startsWith("| ") && !l.startsWith("| Group") && !l.startsWith("| ---"));
const ids = rows.flatMap((row) => [...row.split("|")[2]!.matchAll(/`([^`]+)`/g)].map((m) => m[1]!));
const configs = read("oxlint.config.ts") + read("eslint.config.js");
const locked = Object.keys(z.object({ rules: z.record(z.string(), z.unknown()) }).parse(JSON.parse(read("lintrules.lock"))).rules);
const isOn = (name: string) => new RegExp(`"${name}": \\[?\\s*"error"`).test(configs);
const builtIn = (id: string) => id.includes("/") || ["no-console", "no-restricted-imports"].includes(id);

it("lists rules in AGENTS.md", () => {
  expect(ids.length).toBeGreaterThan(40);
});

it.each(ids.filter((id) => id.startsWith("contract:")))("has a test for %s", (id) => {
  expect(existsSync(join(ROOT, "scripts", `${id.slice("contract:".length)}.contract.test.ts`))).toBe(true);
});

it.each(ids.filter(builtIn))("turns on built-in rule %s", (id) => {
  expect(isOn(id)).toBe(true);
});

it.each(ids.filter((id) => !builtIn(id) && !id.startsWith("contract:")))("installs, locks and turns on %s", (id) => {
  expect(existsSync(join(ROOT, "lint-rules", id, "lintrule.json"))).toBe(true);
  expect(locked).toContain(id);
  expect(isOn(`lintrules/${id}`)).toBe(true);
});
