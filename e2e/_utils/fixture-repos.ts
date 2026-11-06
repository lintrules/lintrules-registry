import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { FIXTURE_REGISTRY } from "./paths";

type File = { path: string; content: string };
export type Push = { files: File[]; symlinks?: { path: string; target: string }[]; private?: boolean };

// A rule from e2e/fixtures/registry/<owner>/<name>/<version>/, placed at lint-rules/<name>/ in a repo.
export const fixtureRule = (name: string, version: string, owner = "lintrules"): File[] => {
  const dir = join(FIXTURE_REGISTRY, owner, name, version);
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => ({
      path: `lint-rules/${name}/${relative(dir, join(d.parentPath, d.name)).split(sep).join("/")}`,
      content: readFileSync(join(d.parentPath, d.name), "utf8"),
    }));
};

export const withFile = (files: readonly File[], path: string, content: string): File[] => [...files.filter((f) => f.path !== path), { path, content }];

// Pushes one commit holding exactly these files to a repo on the git fixture server; returns its sha.
export const pushRepo = async (githubApiUrl: string, owner: string, repo: string, push: Push) => {
  const res = await fetch(`${githubApiUrl}/_fixture/repos/${owner}/${repo}`, { method: "POST", body: JSON.stringify(push) });
  if (res.status !== 201) throw new Error(`the git fixture server refused the push: ${await res.text()}`);
  return ((await res.json()) as { sha: string }).sha;
};
