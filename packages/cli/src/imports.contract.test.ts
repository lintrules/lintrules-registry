import { readFileSync, statSync } from "node:fs";
import { builtinModules } from "node:module";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = import.meta.dirname;
const pkg = JSON.parse(readFileSync(join(SRC, "..", "package.json"), "utf8")) as { dependencies: Record<string, string> };
const DEPS = new Set(Object.keys(pkg.dependencies));
const BUILTINS = new Set(builtinModules);

const specifiers = (file: string, dynamic: boolean) => {
  const text = readFileSync(file, "utf8");
  const stat = [...text.matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^"';]*?from\s+)?["']([^"']+)["']/g)].map((m) => m[1]!);
  const dyn = dynamic ? [...text.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)].map((m) => m[1]!) : [];
  return [...stat, ...dyn];
};
const toFile = (from: string, spec: string) => resolve(dirname(from), spec.replace(/\.js$/, ".ts"));
const isFile = (path: string) => statSync(path, { throwIfNoEntry: false })?.isFile() === true;

const graph = (entry: string, dynamic: boolean) => {
  const seen = new Set<string>();
  const external = new Set<string>();
  const visit = (file: string) => {
    if (seen.has(file)) return;
    seen.add(file);
    for (const spec of specifiers(file, dynamic)) {
      if (spec.startsWith(".")) {
        const target = toFile(file, spec);
        if (isFile(target)) visit(target);
        else external.add(`${relative(SRC, file)} -> ${spec} (missing)`);
      } else external.add(spec);
    }
  };
  visit(entry);
  return { files: [...seen].map((f) => relative(SRC, f).split(sep).join("/")), external: [...external] };
};

describe("imports", () => {
  const all = graph(join(SRC, "bin.ts"), true);

  it("reach only node builtins and declared dependencies", () => {
    const packageOf = (spec: string) => (spec.startsWith("@") ? spec.split("/").slice(0, 2).join("/") : spec.split("/")[0]!);
    const bad = all.external.filter((s) => !s.startsWith("node:") && !BUILTINS.has(s) && !DEPS.has(packageOf(s)));
    expect(bad).toEqual([]);
  });

  it("keep startup lean: bin.ts never statically loads zod or the registry client", () => {
    const startup = graph(join(SRC, "bin.ts"), false);
    expect(startup.external).not.toContain("zod");
    expect(startup.files.filter((f) => f.startsWith("clients/"))).toEqual([]);
  });
});
