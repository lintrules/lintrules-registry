import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { beforeAll, describe, expect, inject, it, vi } from "vitest";

const FIXTURES = join(import.meta.dirname, "../../../e2e/fixtures/registry/lintrules");

const ruleFiles = (name: string, version: string, under = "") => {
  const dir = join(FIXTURES, name, version);
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => ({ path: `${under}${relative(dir, join(d.parentPath, d.name)).split(sep).join("/")}`, content: readFileSync(join(d.parentPath, d.name), "utf8") }));
};

const withFile = (files: { path: string; content: string }[], path: string, content: string) => [...files.filter((f) => f.path !== path), { path, content }];

// The registry module reads its env once, on import: point GitHub at the run's git fixture server
// and drop the app credentials, so nothing here reaches github.com.
const load = async () => {
  vi.stubEnv("GITHUB_API_URL", inject("githubApiUrl"));
  for (const k of ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_APP_INSTALLATION_ID"]) vi.stubEnv(k, "");
  const [{ validateVersion }, { indexCommit }, { db }] = await Promise.all([import("./validate-version"), import("./index-commit"), import("../db")]);
  return { validateVersion, indexCommit, db };
};

const push = async (owner: string, repo: string, body: { files: { path: string; content: string }[]; symlinks?: { path: string; target: string }[] }) => {
  const res = await fetch(`${inject("githubApiUrl")}/_fixture/repos/${owner}/${repo}`, { method: "POST", body: JSON.stringify(body) });
  expect(res.status).toBe(201);
  return ((await res.json()) as { sha: string }).sha;
};

const requests = async () => (await (await fetch(`${inject("githubApiUrl")}/_fixture/requests`)).json()) as string[];

describe("validateVersion", () => {
  const loaded = load();

  it("passes a sound rule on every linter it lists", async () => {
    const { validateVersion } = await loaded;
    expect(await validateVersion("no-em-dash", ruleFiles("no-em-dash", "1.1.0"), null)).toMatchObject({
      ok: true,
      value: { version: "1.1.0", problems: [], checks: [{ linter: "eslint", passed: true }, { linter: "oxlint", passed: true }] },
    });
  });

  it("names the fixture file and line a rule fails to report", async () => {
    const { validateVersion } = await loaded;
    const files = withFile(ruleFiles("no-em-dash", "1.1.0"), "fixtures/invalid/quiet.ts", 'export const plain = "no dash here"; // expect\n');
    const validated = await validateVersion("no-em-dash", files, null);
    expect(validated.ok && validated.value.problems).toEqual([
      "eslint: invalid/quiet.ts: expected a report on line 1, got none",
      "oxlint: invalid/quiet.ts: expected a report on line 1, got none",
    ]);
    expect(validated.ok && validated.value.checks).toEqual([{ linter: "eslint", passed: false }, { linter: "oxlint", passed: false }]);
  });

  it("rejects a library that is not on npm, by name", async () => {
    const { validateVersion } = await loaded;
    const missing = `lintrules-no-such-package-${randomBytes(4).toString("hex")}`;
    const base = ruleFiles("no-em-dash", "1.1.0");
    const manifest = { ...(JSON.parse(base.find((f) => f.path === "lintrule.json")!.content) as object), libraries: [missing] };
    const files = withFile(withFile(base, "lintrule.json", JSON.stringify(manifest)), "fixtures/invalid/lib.ts", `import "${missing}";\nexport const a = "x \\u2014 y"; // expect\n`);
    const validated = await validateVersion("no-em-dash", files, null);
    expect(validated.ok && validated.value.problems).toEqual([`libraries: "${missing}" does not exist on npm. Write the full name, scope included`]);
  });

  it("refuses a manifest whose id is not its folder", async () => {
    const { validateVersion } = await loaded;
    const validated = await validateVersion("other-name", ruleFiles("no-em-dash", "1.1.0"), null);
    expect(validated.ok && validated.value.problems[0]).toMatch(/id is "no-em-dash", but the rule lives in lint-rules\/other-name\//);
  });
});

describe.runIf(process.env.RUN_DB)("indexCommit against Postgres and the git fixture server", () => {
  const owner = `test-${randomBytes(4).toString("hex")}`;
  const loaded = load();
  beforeAll(async () => {
    await loaded;
  });

  it("refuses a symlink by its git mode and never reads what it points at", async () => {
    const { indexCommit } = await loaded;
    const sha = await push(owner, "links", {
      files: [...ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/"), { path: "lint-rules/escape/lintrule.json", content: "{}" }],
      symlinks: [
        { path: "lint-rules/escape/fixtures", target: "../../../../etc" },
        { path: "lint-rules/passwd", target: "../../../etc/passwd" },
      ],
    });
    const indexed = await indexCommit((await loaded).db, owner, "links", sha);
    expect(indexed.ok).toBe(true);
    const results = indexed.ok ? indexed.value.results : [];
    expect(results.find((r) => r.rule === "escape")).toEqual({
      rule: "escape",
      version: null,
      status: "rejected",
      problems: ["lint-rules/escape/fixtures: is a symlink; a rule folder may hold only regular files"],
    });
    expect(results.find((r) => r.rule === "passwd")).toMatchObject({ status: "rejected", problems: ["lint-rules/passwd: is a symlink; a rule folder may hold only regular files"] });
    expect(results.find((r) => r.rule === "no-em-dash")).toMatchObject({ status: "valid", version: "1.1.0" });
    const tree = await (await fetch(`${inject("githubApiUrl")}/repos/${owner}/links/git/trees/${sha}:lint-rules?recursive=1`)).json();
    const linkShas = (tree as { tree: { mode: string; sha: string }[] }).tree.filter((e) => e.mode === "120000").map((e) => e.sha);
    expect((await requests()).filter((r) => linkShas.some((s) => r.includes(s)))).toEqual([]);
  });

  it("answers a known commit from the database, and stores one version when two indexers race", async () => {
    const { indexCommit, db } = await loaded;
    const sha = await push(owner, "race", { files: ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/") });
    const [a, b] = await Promise.all([indexCommit(db, owner, "race", sha), indexCommit(db, owner, "race", sha)]);
    expect([a.ok, b.ok]).toEqual([true, true]);
    const before = (await requests()).length;
    const again = await indexCommit(db, owner, "race", sha);
    expect(again).toMatchObject({ ok: true, value: { indexedNow: false, results: [{ rule: "no-em-dash", version: "1.1.0", status: "valid" }] } });
    expect((await requests()).length).toBe(before);
    expect(await db.ruleVersion.count({ where: { rule: { repo: "race", publisher: { login: owner } } } })).toBe(1);
    expect(await db.indexedCommit.count({ where: { owner, repo: "race" } })).toBe(1);
  });

  it("keeps a valid version immutable: the same version with new files at a later commit is rejected", async () => {
    const { indexCommit, db } = await loaded;
    const first = await push(owner, "bump", { files: ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/") });
    expect(await indexCommit(db, owner, "bump", first)).toMatchObject({ ok: true, value: { results: [{ status: "valid" }] } });
    const edited = withFile(ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/"), "lint-rules/no-em-dash/fixtures/valid/more.ts", "export const b = 1;\n");
    const second = await push(owner, "bump", { files: edited });
    expect(await indexCommit(db, owner, "bump", second)).toMatchObject({
      ok: true,
      value: { results: [{ status: "rejected", problems: ['lintrule.json: version 1.1.0 is already listed with different files; raise "version" to publish this change'] }] },
    });
  });

  it("says a missing or private repo is not public", async () => {
    const { indexCommit, db } = await loaded;
    const sha = await push(owner, "hidden", { files: ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/") });
    await fetch(`${inject("githubApiUrl")}/_fixture/repos/${owner}/hidden`, {
      method: "POST",
      body: JSON.stringify({ files: ruleFiles("no-em-dash", "1.1.0", "lint-rules/no-em-dash/"), private: true }),
    });
    expect(await indexCommit(db, owner, "hidden", sha)).toMatchObject({ ok: false, error: { _tag: "NotFound", message: `${owner}/hidden is not a public GitHub repo.` } });
    expect(await indexCommit(db, owner, "nowhere", sha)).toMatchObject({ ok: false, error: { _tag: "NotFound", message: `${owner}/nowhere is not a public GitHub repo.` } });
  });
});
