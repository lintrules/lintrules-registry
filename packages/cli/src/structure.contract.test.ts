import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = import.meta.dirname;
const TOP = new Set(["bin.ts", "commands", "clients", "core", "_generated", "_test"]);
const MANY_EXPORTS = new Set(["core/errors/result.ts", "core/errors/cli-error.ts"]);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const rel = (path: string) => relative(SRC, path).split(sep).join("/");
const sources = walk(SRC).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts") && !rel(f).startsWith("_generated/") && !rel(f).startsWith("_test/"));
const importsOf = (file: string) =>
  [...readFileSync(file, "utf8").matchAll(/(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^"';]*?from\s+["'](\.[^"']+)["']/g)].map((m) =>
    rel(resolve(dirname(file), m[1]!.replace(/\.js$/, ".ts"))),
  );
const commandFolders = readdirSync(join(SRC, "commands")).filter((d) => d !== "_utils");

describe("src layout", () => {
  it("holds only bin.ts, commands, clients, core, _generated and _test", () => {
    const extra = readdirSync(SRC).filter((name) => !TOP.has(name) && !name.endsWith(".test.ts"));
    expect(extra).toEqual([]);
  });

  it("gives every command an options file that bin.ts imports", () => {
    const bin = readFileSync(join(SRC, "bin.ts"), "utf8");
    for (const name of commandFolders) {
      const camel = name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
      const options = readFileSync(join(SRC, "commands", name, `${name}.options.ts`), "utf8");
      expect(options, name).toContain("cliInput.define(");
      expect(options, name).toMatch(new RegExp(`export \\{ ${camel}Options \\};`));
      expect(bin, name).toContain(`import { ${camel}Options } from "./commands/${name}/${name}.options.js";`);
    }
  });
});

describe("import direction", () => {
  it("keeps core free of clients and commands", () => {
    const bad = sources.filter((f) => rel(f).startsWith("core/")).flatMap((f) => importsOf(f).filter((i) => !i.startsWith("core/") && !i.startsWith("_generated/")).map((i) => `${rel(f)} -> ${i}`));
    expect(bad).toEqual([]);
  });

  it("keeps clients free of commands and bin", () => {
    const bad = sources.filter((f) => rel(f).startsWith("clients/")).flatMap((f) => importsOf(f).filter((i) => i.startsWith("commands/") || i === "bin.ts").map((i) => `${rel(f)} -> ${i}`));
    expect(bad).toEqual([]);
  });

  it("lets a command reach another command only through _utils", () => {
    const bad = sources
      .filter((f) => rel(f).startsWith("commands/") && !rel(f).startsWith("commands/_utils/"))
      .flatMap((f) => {
        const own = rel(f).split("/")[1];
        return importsOf(f).filter((i) => i.startsWith("commands/") && !i.startsWith("commands/_utils/") && i.split("/")[1] !== own).map((i) => `${rel(f)} -> ${i}`);
      });
    expect(bad).toEqual([]);
  });
});

describe("exports", () => {
  it("has one value export per file and exports no types", () => {
    const bad = sources
      .filter((f) => !MANY_EXPORTS.has(rel(f)) && rel(f) !== "bin.ts")
      .flatMap((f) => {
        const text = readFileSync(f, "utf8");
        const names = [...text.matchAll(/export \{([^}]*)\}/g)].flatMap((m) => m[1]!.split(",").map((s) => s.trim()).filter(Boolean));
        const direct = [...text.matchAll(/export (?:const|function|class|let) (\w+)/g)].map((m) => m[1]!);
        const types = /export (?:type|interface) /.test(text) || names.some((n) => n.startsWith("type "));
        const count = names.length + direct.length;
        return count === 1 && !types ? [] : [`${rel(f)}: ${count} value exports${types ? ", exports a type" : ""}`];
      });
    expect(bad).toEqual([]);
  });
});
