import { createHash, randomBytes } from "node:crypto";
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
  const [{ cliCaller }, { db }, { env }, { publishVersion }, { ruleHash }, { testRuleFiles }, { setGardener }, { gardenerStatus }] = await Promise.all([
    import("../../caller.fixture"),
    import("../../../db"),
    import("../../../../env"),
    import("../../../registry/publish-version"),
    import("../../../registry/rule-hash"),
    import("../../../registry/test-rule-files.fixture"),
    import("../../../gardeners/set-gardener"),
    import("../../../gardeners/gardener-status"),
  ]);
  return { cliCaller, db, env, publishVersion, ruleHash, testRuleFiles, setGardener, gardenerStatus };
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
    expect(await cliCaller().resolveRule({ owner, repo: "garden" })).toEqual({ owner, repo: "garden", sha, indexed: false, rules: [], rejected: [], gardener: { login: owner, verified: false } });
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

describe.runIf(process.env.RUN_DB)("installs and gardeners", () => {
  const loaded = load();
  const project = (n: number) => createHash("sha256").update(`project ${n}`).digest("hex");
  const today = () => new Date(new Date().toISOString().slice(0, 10));
  const setUser = (login: string, id: number | null) => fetch(`${inject("githubApiUrl")}/_fixture/users/${login}`, { method: "POST", body: JSON.stringify({ id }) });

  const plantedOwner = async () => {
    const { db, publishVersion, testRuleFiles } = await loaded;
    const owner = `test-${randomBytes(4).toString("hex")}`;
    expect(await publishVersion(db, { owner, repo: "rules", name: "counted", version: "1.0.0", status: "valid", files: testRuleFiles(owner, "counted", "1.0.0") })).toMatchObject({ ok: true });
    const installs = async () =>
      (await db.installDay.findMany({ where: { rule: { name: "counted", repo: "rules", publisher: { login: owner } } }, select: { day: true, count: true } }));
    return { owner, installs };
  };

  it("counts a plant once per project per rule per day, and a plain resolve never", async () => {
    const { cliCaller } = await loaded;
    const { owner, installs } = await plantedOwner();
    const pinned = { owner, repo: "rules", rule: "counted", version: "1.0.0" };
    await cliCaller().resolveRule(pinned);
    expect(await installs()).toEqual([]);
    await cliCaller().resolveRule({ ...pinned, plant: { project: project(1) } });
    await cliCaller().resolveRule({ ...pinned, plant: { project: project(1) } });
    expect(await installs()).toEqual([{ day: today(), count: 1 }]);
    await Promise.all([2, 2, 2].map((n) => cliCaller().resolveRule({ ...pinned, plant: { project: project(n) } })));
    expect(await installs()).toEqual([{ day: today(), count: 2 }]);
    await cliCaller().resolveRule(pinned);
    expect(await installs()).toEqual([{ day: today(), count: 2 }]);
  });

  it("counts the same project again on the next UTC day", async () => {
    const { db } = await loaded;
    const { countPlant } = await import("../../../installs/count-plant");
    const { owner, installs } = await plantedOwner();
    const plant = { owner, repo: "rules", names: ["counted"], project: project(1) };
    expect(await countPlant(db, { ...plant, now: new Date("2026-03-01T23:59:59Z") })).toMatchObject({ ok: true, value: 1 });
    expect(await countPlant(db, { ...plant, now: new Date("2026-03-01T00:00:00Z") })).toMatchObject({ ok: true, value: 0 });
    expect(await countPlant(db, { ...plant, now: new Date("2026-03-02T00:00:01Z") })).toMatchObject({ ok: true, value: 1 });
    expect((await installs()).map((d) => [d.day.toISOString().slice(0, 10), d.count]).sort()).toEqual([["2026-03-01", 1], ["2026-03-02", 1]]);
  });

  it("verifies the lintrules org from the first migration", async () => {
    const { db, gardenerStatus } = await loaded;
    expect(await gardenerStatus(db, "lintrules")).toEqual({ login: "lintrules", verified: true });
  });

  it("keeps a badge on the GitHub id when the login is renamed, and never gives it to whoever takes the old login", async () => {
    const { cliCaller, db, setGardener } = await loaded;
    const { owner } = await plantedOwner();
    const renamed = `${owner}-renamed`;
    const id = 20_000_000_000 + randomBytes(3).readUIntBE(0, 3);
    await setUser(owner, id);
    expect(await cliCaller().resolveRule({ owner, repo: "rules", rule: "counted", version: "1.0.0" })).toMatchObject({ gardener: { login: owner, verified: false } });
    const granted = await setGardener(db, owner, { verified: true, note: "test" });
    expect(granted).toMatchObject({ ok: true, value: { login: owner, changed: true } });
    expect(await setGardener(db, owner, { verified: true, note: "test" })).toMatchObject({ ok: true, value: { changed: false } });
    expect((await cliCaller().resolveRule({ owner, repo: "rules", rule: "counted", version: "1.0.0" })).gardener.verified).toBe(true);
    expect(granted.ok && granted.value.githubId).toBe(BigInt(id));
    await setUser(renamed, id);
    await setUser(owner, id + 1);
    const { gardenerStatus } = await loaded;
    expect(await gardenerStatus(db, renamed)).toEqual({ login: renamed, verified: true });
    expect(await gardenerStatus(db, owner)).toEqual({ login: owner, verified: false });
    expect(await setGardener(db, renamed, { verified: false, note: "revoked" })).toMatchObject({ ok: true, value: { login: renamed, verifiedAt: null, changed: true } });
    expect(await gardenerStatus(db, renamed)).toEqual({ login: renamed, verified: false });
  });
});
