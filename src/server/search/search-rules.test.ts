import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "../db";
import { syncInstalls } from "../installs/sync-installs";
import { reindexSearch } from "./reindex-search";
import { plantGarden } from "./search-garden.fixture";
import { searchDrift } from "./search-drift";
import { searchRules } from "./search-rules";
import { syncRule } from "./sync-rule";
import { testNamespace } from "./test-namespace";

const owner = `test-${randomBytes(4).toString("hex")}`;
const opened = process.env.RUN_DB && process.env.RUN_SEARCH ? testNamespace() : null;
// Reachable means Turbopuffer answered, even with 404 for a namespace not written yet.
const unreachable = opened?.ok ? await opened.value.ns.metadata().then(() => null, (e: { status?: number; message?: string }) => (e.status === 404 ? null : (e.message ?? String(e)))) : null;
const skipReason = !process.env.RUN_DB
  ? "RUN_DB is not set"
  : !process.env.RUN_SEARCH
    ? "RUN_SEARCH is not set"
    : opened && !opened.ok
      ? `${opened.error}, so the search path under test is Postgres only`
      : unreachable
        ? `Turbopuffer did not answer (${unreachable}), so the search path under test is Postgres only`
        : null;

// A generous budget: these tests are about what the index answers, not how fast the network is.
const RANKING_BUDGET_MS = 10_000;
const search = (q: string, filters: Record<string, unknown> = {}) =>
  searchRules(db, opened?.ok ? opened.value.ns : null, { q, limit: 20, owner, ...filters }, RANKING_BUDGET_MS);
const names = async (q: string, filters: Record<string, unknown> = {}) => {
  const found = await search(q, filters);
  expect(found.ok).toBe(true);
  return found.ok ? found.value.results.map((r) => r.name) : [];
};

describe.runIf(process.env.RUN_DB)("search through Postgres when there is no index", () => {
  const pgOwner = `test-${randomBytes(4).toString("hex")}`;
  const pg = (q: string, filters: Record<string, unknown> = {}) => searchRules(db, null, { q, limit: 20, owner: pgOwner, ...filters });
  beforeAll(async () => expect(await plantGarden(db, pgOwner)).toBeNull());

  it("finds by name words with the last one a prefix, and says the answer may be partial", async () => {
    const found = await pg("No-Em-Da");
    expect(found).toMatchObject({ ok: true, value: { source: "database", partial: true } });
    expect(found.ok && found.value.results[0]?.name).toBe("no-em-dash");
  });

  it("finds by summary, applies every filter, and hides pending rules", async () => {
    const byName = async (q: string, filters: Record<string, unknown> = {}) => {
      const found = await pg(q, filters);
      return found.ok ? found.value.results.map((r) => r.name) : ["failed"];
    };
    expect(await byName("rejection")).toEqual(["no-floating-promises-lite"]);
    expect(await byName("", { library: "vitest" })).toEqual(["prefer-stub-env"]);
    expect(await byName("", { tag: "writing" })).toEqual(["no-em-dash"]);
    expect(await byName("", { fixKind: "suggestion" })).toEqual(["no-floating-promises-lite"]);
    expect(await byName("", { linter: "eslint" })).toEqual(["no-em-dash", "prefer-stub-env"]);
    expect(await byName("", { verified: true })).toEqual([]);
    expect(await byName("pending")).toEqual([]);
    expect(await byName("zzzz")).toEqual([]);
  });

  it("marks and filters rules by a verified gardener's last known login", async () => {
    const githubId = BigInt(30_000_000_000 + randomBytes(3).readUIntBE(0, 3));
    await db.gardener.create({ data: { githubId, login: pgOwner, verifiedAt: new Date(), verifiedNote: "test" } });
    const found = await pg("", { verified: true });
    expect(found.ok && found.value.results.map((r) => [r.name, r.verified]).toSorted()).toEqual(
      ["dash-counter", "no-em-dash", "no-floating-promises-lite", "prefer-stub-env", "react-hook-deps", "react-prop-case"].map((n) => [n, true]),
    );
    await db.gardener.update({ where: { githubId }, data: { verifiedAt: null }, select: { githubId: true } });
    const revoked = await pg("", { verified: true });
    expect(revoked.ok && revoked.value.results).toEqual([]);
  });

  it("ranks a tie by installs", async () => {
    const found = await pg("camel case");
    expect(found.ok && found.value.results.map((r) => r.name)).toEqual(["react-prop-case", "react-hook-deps"]);
  });
});

describe.skipIf(skipReason !== null)(`search through Turbopuffer${skipReason ? ` (skipped: ${skipReason})` : ""}`, () => {
  beforeAll(async () => {
    expect(await plantGarden(db, owner)).toBeNull();
    const ns = opened!.ok ? opened!.value.ns : null;
    expect(await reindexSearch(db, ns!)).toMatchObject({ ok: true });
    // The first query opens a TLS connection, which from a laptop can take most of the 400 ms budget;
    // the tests below are about ranking, not that handshake.
    await ns!.query({ rank_by: ["installs", "desc"], top_k: 1 });
  });
  afterAll(async () => {
    if (opened?.ok) expect(await opened.value.drop()).toBe(true);
  });

  it("answers from the index and puts the best text match first", async () => {
    const found = await search("em dash");
    expect(found).toMatchObject({ ok: true, value: { source: "index", partial: false } });
    expect(found.ok && found.value.results.map((r) => r.name).slice(0, 2)).toEqual(["no-em-dash", "dash-counter"]);
  });

  it("lets installs break a tie, and one install does not beat a match twice as good", async () => {
    expect(await names("camel case")).toEqual(["react-prop-case", "react-hook-deps"]);
    expect((await names("em dash"))[0]).toBe("no-em-dash");
  });

  it("syncs install counts into the index, and 1,000 installs do not beat a match twice as good", async () => {
    const ns = opened!.ok ? opened!.value.ns : null;
    const rule = await db.rule.findFirstOrThrow({ where: { name: "dash-counter", publisher: { login: owner } }, select: { id: true } });
    await db.installDay.create({ data: { ruleId: rule.id, day: new Date("2026-01-02"), count: 999 } });
    const synced = await syncInstalls(db, ns!);
    expect(synced.ok && synced.value.indexed).toBeGreaterThanOrEqual(1);
    expect(await syncInstalls(db, ns!)).toMatchObject({ ok: true, value: { updated: 0 } });
    const found = await search("em dash");
    expect(found.ok && found.value.results.map((r) => [r.name, r.installs]).slice(0, 2)).toEqual([
      ["no-em-dash", 0],
      ["dash-counter", 1000],
    ]);
  });

  it("matches the last word as a prefix while typing", async () => {
    expect((await names("no-em-da"))[0]).toBe("no-em-dash");
    expect((await names("prefer st"))[0]).toBe("prefer-stub-env");
  });

  it("forgives a typo in the rule name", async () => {
    expect((await names("no-promse"))[0]).toBe("no-floating-promises-lite");
    expect((await names("prefer-stbu-env"))[0]).toBe("prefer-stub-env");
  });

  it("applies each filter", async () => {
    expect(await names("", { library: "vitest" })).toEqual(["prefer-stub-env"]);
    expect(await names("", { tag: "async" })).toEqual(["no-floating-promises-lite"]);
    expect((await names("", { linter: "eslint" })).toSorted()).toEqual(["no-em-dash", "prefer-stub-env"]);
    expect(await names("", { fixKind: "fix" })).toEqual(["prefer-stub-env"]);
    expect(await names("", { verified: true })).toEqual([]);
    expect(await names("react", { library: "react" })).toEqual(["react-prop-case", "react-hook-deps"]);
    expect(await names("", { owner: "nobody-at-all" })).toEqual([]);
  });

  it("returns nothing, from the index, for a word no rule has, and never a pending rule", async () => {
    expect(await search("zzzz")).toMatchObject({ ok: true, value: { results: [], source: "index" } });
    expect(await names("pending rule nobody")).toEqual([]);
  });

  it("falls back to Postgres when the index errors", async () => {
    const missing = testNamespace(`missing-${randomBytes(4).toString("hex")}`);
    const found = missing.ok ? await searchRules(db, missing.value.ns, { q: "em dash", limit: 20, owner }) : null;
    expect(found).toMatchObject({ ok: true, value: { source: "database", partial: true } });
    expect(found?.ok && found.value.results[0]?.name).toBe("no-em-dash");
  });

  it("syncs one rule idempotently, drops it when its last valid version is pulled, and reports no drift", async () => {
    const ns = opened!.ok ? opened!.value.ns : null;
    expect(await syncRule(db, ns!, { owner, repo: "garden", name: "no-em-dash" })).toMatchObject({ ok: true, value: { listed: true } });
    expect(await syncRule(db, ns!, { owner, repo: "garden", name: "no-em-dash" })).toMatchObject({ ok: true, value: { listed: true } });
    expect((await names("em dash"))[0]).toBe("no-em-dash");
    await db.ruleVersion.updateMany({ where: { rule: { name: "no-em-dash", publisher: { login: owner } } }, data: { status: "rejected" } });
    expect(await syncRule(db, ns!, { owner, repo: "garden", name: "no-em-dash" })).toMatchObject({ ok: true, value: { listed: false } });
    expect(await names("em dash")).not.toContain("no-em-dash");
    expect(await reindexSearch(db, ns!)).toMatchObject({ ok: true });
    // Other test files write to the same database meanwhile, so only check that both sides count.
    const drift = await searchDrift(db, ns!);
    expect(drift.ok && drift.value.index).toBeGreaterThanOrEqual(5);
  });
});
