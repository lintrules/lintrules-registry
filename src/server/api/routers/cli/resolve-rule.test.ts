import { randomBytes } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { beforeAll, describe, expect, inject, it, vi } from "vitest";

const FIXTURE_RULE = join(import.meta.dirname, "../../../../../e2e/fixtures/registry/lintrules/no-em-dash/1.1.0");
const fixtureFiles = (under: string) =>
  readdirSync(FIXTURE_RULE, { recursive: true, withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => ({ path: `${under}${relative(FIXTURE_RULE, join(d.parentPath, d.name)).split(sep).join("/")}`, content: readFileSync(join(d.parentPath, d.name), "utf8") }));

// The registry reads its env on import, so GitHub is pointed at the run's git fixture server first.
const load = async () => {
  vi.stubEnv("GITHUB_API_URL", inject("githubApiUrl"));
  for (const k of ["GITHUB_APP_ID", "GITHUB_APP_PRIVATE_KEY", "GITHUB_APP_INSTALLATION_ID"]) vi.stubEnv(k, "");
  const [{ cliCaller }, { db }, { env }, { publishVersion }, { ruleHash }, { testRuleFiles }] = await Promise.all([
    import("../../caller.fixture"),
    import("../../../db"),
    import("../../../../env"),
    import("../../../registry/publish-version"),
    import("../../../registry/rule-hash"),
    import("../../../registry/test-rule-files.fixture"),
  ]);
  return { cliCaller, db, env, publishVersion, ruleHash, testRuleFiles };
};

describe.runIf(process.env.RUN_DB)("resolveRule against Postgres", () => {
  const owner = `test-${randomBytes(4).toString("hex")}`;
  const repo = "rules";
  const loaded = load();

  beforeAll(async () => {
    const { db, publishVersion, testRuleFiles } = await loaded;
    for (const [name, version, status] of [["staged", "1.0.0", "valid"], ["staged", "1.1.0", "pending"], ["tampered", "1.0.0", "valid"]] as const) {
      const published = await publishVersion(db, { owner, repo, name, version, status, files: testRuleFiles(owner, name, version) });
      expect(published).toMatchObject({ ok: true, value: { inserted: true } });
    }
  });

  it("serves a listed version from the database without asking GitHub, and hides a pending one", async () => {
    const { cliCaller, ruleHash } = await loaded;
    const pinned = await cliCaller().resolveRule({ owner, repo, rule: "staged", version: "1.0.0" });
    expect(pinned).toMatchObject({ indexed: true, rules: [{ name: "staged", version: "1.0.0" }], rejected: [] });
    expect(ruleHash(pinned.rules[0]!.files)).toBe(pinned.rules[0]!.hash);
    await expect(cliCaller().resolveRule({ owner, repo, rule: "staged", version: "1.1.0" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("withholds the files of a tampered blob, so the CLI's hash check refuses it", async () => {
    const { cliCaller, db, env, ruleHash } = await loaded;
    const row = await db.ruleVersion.findFirstOrThrow({
      where: { version: "1.0.0", rule: { name: "tampered", repo, publisher: { login: owner } } },
      select: { blobKey: true, hash: true },
    });
    writeFileSync(join(resolve(env.LINTRULES_BLOB_DIR), row.blobKey), "not the bytes that were stored");
    const served = await cliCaller().resolveRule({ owner, repo, rule: "tampered", version: "1.0.0" });
    expect(served.rules[0]!.hash).toBe(row.hash);
    expect(served.rules[0]!.files).toEqual([]);
    expect(ruleHash(served.rules[0]!.files)).not.toBe(row.hash);
  });

  it("reports a new head commit as unindexed, then serves it once indexRule has run", async () => {
    const { cliCaller } = await loaded;
    const res = await fetch(`${inject("githubApiUrl")}/_fixture/repos/${owner}/garden`, {
      method: "POST",
      body: JSON.stringify({ files: [...fixtureFiles("lint-rules/no-em-dash/"), { path: "lint-rules/broken/lintrule.json", content: "{" }] }),
    });
    const { sha } = (await res.json()) as { sha: string };
    expect(await cliCaller().resolveRule({ owner, repo: "garden" })).toEqual({ owner, repo: "garden", sha, indexed: false, rules: [], rejected: [] });
    const indexed = await cliCaller().indexRule({ owner, repo: "garden", sha });
    expect(indexed.results.map((r) => [r.rule, r.status])).toEqual([["broken", "rejected"], ["no-em-dash", "valid"]]);
    const all = await cliCaller().resolveRule({ owner, repo: "garden", sha });
    expect(all.rules.map((r) => `${r.name}@${r.version}`)).toEqual(["no-em-dash@1.1.0"]);
    expect(all.rejected).toMatchObject([{ rule: "broken", version: null, status: "rejected" }]);
    expect((await cliCaller().resolveRule({ owner, repo: "garden", rule: "no-em-dash" })).rules).toHaveLength(1);
    await expect(cliCaller().resolveRule({ owner, repo: "garden", rule: "nope" })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: `${owner}/garden/nope is not in the registry. ${owner}/garden@${sha.slice(0, 7)} has these rules: broken, no-em-dash.`,
    });
  });

  it("answers NOT_FOUND for a repo GitHub does not have", async () => {
    const { cliCaller } = await loaded;
    await expect(cliCaller().resolveRule({ owner, repo: "nothing" })).rejects.toMatchObject({ code: "NOT_FOUND", message: `${owner}/nothing is not a public GitHub repo.` });
  });
});
