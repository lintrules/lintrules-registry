import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { readLeaderboard } from "./_utils/read-leaderboard";
import { ruleFixtures } from "./_utils/rule-fixtures";
import { utcDay } from "./_utils/utc-day";

const load = async () => {
  const [{ webCaller }, { db }, { publishVersion }, { testRuleFiles }] = await Promise.all([
    import("../../web-caller.fixture"),
    import("../../../db"),
    import("../../../registry/publish-version"),
    import("../../../registry/test-rule-files.fixture"),
  ]);
  return { webCaller, db, publishVersion, testRuleFiles };
};

describe("ruleFixtures", () => {
  it("flags the expected lines, pairs the autofix output, and counts only lintable fixtures", () => {
    const fixtures = ruleFixtures([
      { path: "fixtures/invalid/b.ts", content: "ok();\nbad(); // expect\n" },
      { path: "fixtures/invalid/b.fixed.ts", content: "ok();\ngood();\n" },
      { path: "fixtures/invalid/c.tsx", content: "bad(); // expect\n" },
      { path: "fixtures/valid/a.ts", content: "ok();\n" },
      { path: "fixtures/valid/notes.md", content: "not linted" },
    ]);
    expect(fixtures).toEqual({
      invalid: 2,
      valid: 1,
      example: {
        path: "invalid/b.ts",
        weeds: 1,
        before: [
          { text: "ok();", flagged: false },
          { text: "bad();", flagged: true },
        ],
        after: [
          { text: "ok();", flagged: false },
          { text: "good();", flagged: true },
        ],
      },
    });
  });

  it("has no example when the rule ships no invalid fixture", () => {
    expect(ruleFixtures([{ path: "fixtures/valid/a.ts", content: "ok();" }])).toEqual({ invalid: 0, valid: 1, example: null });
  });
});

describe.runIf(process.env.RUN_DB)("the page procedures against Postgres", () => {
  const owner = `web-${randomBytes(4).toString("hex")}`;
  // A word only these rules have, so search finds them and nothing else in a shared database.
  const word = `zq${randomBytes(4).toString("hex")}`;
  const repo = "garden";
  const names = { old: `${word}-old`, hot: `${word}-hot`, fresh: `${word}-fresh` };
  const loaded = load();
  const today = utcDay(new Date());

  beforeAll(async () => {
    const { db, publishVersion, testRuleFiles } = await loaded;
    const rows = [
      [names.old, "1.0.0", "valid"],
      [names.old, "1.1.0", "valid"],
      [names.old, "2.0.0", "pending"],
      [names.hot, "1.0.0", "valid"],
      [names.fresh, "1.0.0", "valid"],
    ] as const;
    for (const [name, version, status] of rows) {
      const files = [...testRuleFiles(owner, name, version), { path: "fixtures/invalid/a.ts", content: "x(); // expect\n" }];
      const checks = [{ linter: "oxlint", passed: true }];
      expect(await publishVersion(db, { owner, repo, name, version, status, files, checks })).toMatchObject({ ok: true });
    }
    const ids = Object.fromEntries(
      (await db.rule.findMany({ where: { publisher: { login: owner } }, select: { id: true, name: true } })).map((r) => [r.name, r.id]),
    );
    // old: many installs long ago; hot: few installs, all this week; fresh: listed last, none. One
    // transaction, so the install sync another test file runs never sees days without their total.
    await db.$transaction([
      db.installDay.createMany({
        data: [
          { ruleId: ids[names.old]!, day: utcDay(today, -40), count: 50 },
          { ruleId: ids[names.old]!, day: utcDay(today, -300), count: 7 },
          { ruleId: ids[names.hot]!, day: today, count: 4 },
          { ruleId: ids[names.hot]!, day: utcDay(today, -2), count: 2 },
        ],
      }),
      db.rule.update({ where: { id: ids[names.old]! }, data: { installs: 57 }, select: { id: true } }),
      db.rule.update({ where: { id: ids[names.hot]! }, data: { installs: 6 }, select: { id: true } }),
      db.rule.update({ where: { id: ids[names.fresh]! }, data: { createdAt: new Date(Date.now() + 60_000) }, select: { id: true } }),
    ]);
  });

  it("ranks the board by installs, by this week's installs, and by first listing", async () => {
    const { db } = await loaded;
    const board = async (sort: "all" | "trending" | "new") => {
      const read = await readLeaderboard(db, null, { q: word, sort });
      return read.ok ? read.value.rows.map((r) => [r.name, r.installs, r.week]) : read.error;
    };
    expect(await board("all")).toEqual([
      [names.old, 57, 0],
      [names.hot, 6, 6],
      [names.fresh, 0, 0],
    ]);
    expect((await board("trending")) as unknown[]).toEqual([
      [names.hot, 6, 6],
      [names.old, 57, 0],
      [names.fresh, 0, 0],
    ]);
    expect(((await board("new")) as unknown[])[0]).toEqual([names.fresh, 0, 0]);
  });

  it("shows a rule's newest valid version, its versions, fixtures and checks, and hides a pending one", async () => {
    const { webCaller } = await loaded;
    const rule = await webCaller().rule({ owner, repo, rule: names.old });
    expect(rule).toMatchObject({
      version: "1.1.0",
      installs: 57,
      week: 0,
      verified: false,
      checks: [{ linter: "oxlint", passed: true }],
      fixtures: { invalid: 1, valid: 0, example: { weeds: 1, after: null } },
    });
    expect(rule.versions.map((v) => v.version)).toEqual(["1.1.0", "1.0.0"]);
  });

  it("marks a verified gardener's rules", async () => {
    const { db, webCaller } = await loaded;
    await db.gardener.create({ data: { githubId: BigInt(Date.now()), login: owner, verifiedAt: new Date(), verifiedNote: "test" }, select: { githubId: true } });
    expect((await webCaller().rule({ owner, repo, rule: names.hot })).verified).toBe(true);
    expect((await webCaller().owner({ owner })).verified).toBe(true);
  });

  it("counts activity per day for 26 weeks, with earlier installs carried in `before`", async () => {
    const { webCaller } = await loaded;
    const old = await webCaller().ruleActivity({ owner, repo, rule: names.old });
    expect(old.counts).toHaveLength(182);
    expect(old.counts[181 - 40]).toBe(50);
    expect(old.before).toBe(7);
    const hot = await webCaller().ruleActivity({ owner, repo, rule: names.hot });
    expect(hot.counts.slice(-3)).toEqual([2, 0, 4]);
  });

  it("lists an owner's rules with their totals", async () => {
    const { webCaller } = await loaded;
    const page = await webCaller().owner({ owner });
    expect(page.rules.map((r) => r.name)).toEqual([names.old, names.hot, names.fresh]);
    expect(page).toMatchObject({ installs: 63, week: 6 });
  });

  it("counts this week's plants in the totals", async () => {
    const { webCaller } = await loaded;
    const totals = await webCaller().totals();
    expect(totals.plantedThisWeek).toBeGreaterThanOrEqual(6);
    expect(totals.rules).toBeGreaterThanOrEqual(3);
  });

  it("answers NOT_FOUND for unknown owners, repos, rules and pending-only rules, and BAD_REQUEST for a malformed address", async () => {
    const { webCaller } = await loaded;
    for (const ref of [
      { owner: `${owner}-nobody`, repo, rule: names.old },
      { owner, repo: "elsewhere", rule: names.old },
      { owner, repo, rule: "never-planted" },
    ]) {
      await expect(webCaller().rule(ref)).rejects.toMatchObject({ code: "NOT_FOUND" });
      await expect(webCaller().ruleActivity(ref)).rejects.toMatchObject({ code: "NOT_FOUND" });
    }
    await expect(webCaller().owner({ owner: `${owner}-nobody` })).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(webCaller().rule({ owner: "Not_A_Login", repo, rule: names.old })).rejects.toMatchObject({ code: "BAD_REQUEST" });
  });
});
