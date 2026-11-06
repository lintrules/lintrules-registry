import type { PrismaClient } from "@prisma/client";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { appError, type AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { publishVersion } from "./publish-version";

type Seeded = { inserted: number; versions: number; rules: number };

const readTree = async (root: string) => {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = entries.map((e) => {
    const abs = join(e.parentPath, e.name);
    return { path: relative(root, abs).split(sep).join("/"), abs, file: e.isFile() };
  });
  const files = await Promise.all(paths.filter((p) => p.file).map(async (p) => ({ path: p.path, content: await readFile(p.abs, "utf8") })));
  return paths
    .filter((p) => !p.file && p.path.split("/").length === 3)
    .sort((a, b) => (a.path < b.path ? -1 : 1))
    .map((p) => {
      const [owner = "", name = "", version = ""] = p.path.split("/");
      const prefix = `${p.path}/`;
      return { owner, name, version, files: files.filter((f) => f.path.startsWith(prefix)).map((f) => ({ path: f.path.slice(prefix.length), content: f.content })) };
    });
};

// Loads a folder laid out as <owner>/<name>/<version>/ as valid versions. Running it again inserts nothing.
export const seedRegistry = async (db: PrismaClient, root: string): Promise<Result<Seeded, AppError>> => {
  const tree = await fromPromise(readTree(root));
  if (!tree.ok) return err(appError("Internal", `could not read ${root}`, { cause: tree.error }));
  const inserted = await tree.value.reduce<Promise<Result<number, AppError>>>(async (prev, v) => {
    const count = await prev;
    if (!count.ok) return count;
    const published = await publishVersion(db, { ...v, status: "valid" });
    return published.ok ? ok(count.value + (published.value.inserted ? 1 : 0)) : published;
  }, Promise.resolve(ok(0)));
  if (!inserted.ok) return inserted;
  const rules = new Set(tree.value.map((v) => `${v.owner}/${v.name}`));
  return ok({ inserted: inserted.value, versions: tree.value.length, rules: rules.size });
};
