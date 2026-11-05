import { readdir, readFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import { z } from "zod";
import { appError } from "../../../../result/app-error";
import { err, ok } from "../../../../result/result";
import { registryDir } from "../../../../registry-dir";
import { ruleHash } from "./rule-hash";

const manifestSchema = z.object({
  id: z.string(),
  summary: z.string(),
  guards: z.string(),
  languages: z.array(z.string()),
  linters: z.array(z.string()),
  helpers: z.array(z.string()).default([]),
  fixKind: z.enum(["fix", "suggestion", "none"]).default("none"),
  license: z.string(),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

const byVersion = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split(/[.-]/).slice(0, 3).map(Number));
  return x![0]! - y![0]! || x![1]! - y![1]! || x![2]! - y![2]!;
};

const versionsOf = async (dir: string) => (await readdir(dir).catch(() => [])).sort(byVersion);

const filesUnder = async (root: string) => {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const paths = entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
  return Promise.all(
    paths.map(async (abs) => ({ path: relative(root, abs).split(sep).join("/"), content: await readFile(abs, "utf8") })),
  );
};

export const readPublishedRule = async (owner: string, name: string, version: string | undefined) => {
  const ruleDir = join(registryDir(), owner, name);
  const versions = await versionsOf(ruleDir);
  const picked = version ?? versions.at(-1);
  if (!picked || !versions.includes(picked)) {
    const known = versions.length ? ` Published versions: ${versions.join(", ")}.` : "";
    return err(appError("NotFound", `${owner}/${name}${version ? `@${version}` : ""} is not in the registry.${known}`));
  }
  const files = await filesUnder(join(ruleDir, picked));
  const manifestFile = files.find((f) => f.path === "lintrule.json");
  const manifest = manifestSchema.safeParse(manifestFile ? parseJson(manifestFile.content) : null);
  if (!manifest.success) return err(appError("Internal", `${owner}/${name}@${picked} has an unreadable lintrule.json.`));
  return ok({ owner, name, version: picked, hash: ruleHash(files), manifest: manifest.data, files });
};
