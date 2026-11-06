import { createHash, randomBytes } from "node:crypto";
import { describe, expect, it } from "vitest";
import { db } from "../db";
import { publishVersion } from "../registry/publish-version";
import { testRuleFiles } from "../registry/test-rule-files.fixture";
import { countPlant } from "./count-plant";
import { installDrift } from "./install-drift";
import { syncInstalls } from "./sync-installs";

const project = (n: number) => createHash("sha256").update(`sync project ${n}`).digest("hex");

describe.runIf(process.env.RUN_DB)("the install sync", () => {
  it("copies InstallDay totals into Rule.installs, idempotently, and the drift check sees only settled days", async () => {
    const owner = `test-${randomBytes(4).toString("hex")}`;
    expect(await publishVersion(db, { owner, repo: "rules", name: "synced", version: "1.0.0", status: "valid", files: testRuleFiles(owner, "synced", "1.0.0") })).toMatchObject({ ok: true });
    const { id } = await db.rule.findFirstOrThrow({ where: { name: "synced", publisher: { login: owner } }, select: { id: true } });
    const installs = async () => (await db.rule.findUniqueOrThrow({ where: { id }, select: { installs: true } })).installs;
    const drifting = async (at: Date) => {
      const ids = await installDrift(db, at);
      return ids.ok && ids.value.includes(id);
    };
    const now = new Date("2026-05-10T12:00:00Z");
    const plant = { owner, repo: "rules", names: ["synced"] };
    await countPlant(db, { ...plant, project: project(1), now: new Date("2026-05-09T08:00:00Z") });
    await countPlant(db, { ...plant, project: project(1), now });
    await countPlant(db, { ...plant, project: project(2), now });
    expect(await drifting(now)).toBe(true);
    const first = await syncInstalls(db, null, now);
    expect(first.ok && first.value.updated).toBeGreaterThanOrEqual(1);
    expect(await installs()).toBe(3);
    expect(await drifting(now)).toBe(false);
    await countPlant(db, { ...plant, project: project(3), now });
    expect(await drifting(now)).toBe(false);
    expect(await drifting(new Date("2026-05-11T00:00:01Z"))).toBe(true);
    await syncInstalls(db, null, now);
    expect(await installs()).toBe(4);
  });
});
