import { randomBytes } from "node:crypto";
import { beforeAll, describe, expect, it } from "vitest";
import { db } from "../db";
import { publishVersion } from "./publish-version";
import { testRuleFiles } from "./test-rule-files.fixture";

describe.runIf(process.env.RUN_DB)("a valid RuleVersion is immutable", () => {
  const owner = `test-${randomBytes(4).toString("hex")}`;
  const where = () => ({ version: "1.0.0", rule: { name: "frozen", repo: "rules", publisher: { login: owner } } });

  beforeAll(async () => {
    const published = await publishVersion(db, { owner, repo: "rules", name: "frozen", version: "1.0.0", status: "valid", files: testRuleFiles(owner, "frozen", "1.0.0") });
    expect(published.ok).toBe(true);
  });

  it("rejects an UPDATE to a valid row's hash, manifest or blob key", async () => {
    const before = await db.ruleVersion.findFirstOrThrow({ where: where(), select: { ruleId: true, hash: true } });
    const key = { ruleId_version: { ruleId: before.ruleId, version: "1.0.0" } };
    for (const change of [{ hash: "sha256-forged" }, { manifest: { id: "forged" } }, { blobKey: "rules/forged.tar" }])
      await expect(db.ruleVersion.update({ where: key, data: change, select: { hash: true } })).rejects.toThrow(/is valid and immutable/);
    expect(await db.ruleVersion.findFirstOrThrow({ where: where(), select: { hash: true } })).toEqual({ hash: before.hash });
  });

  it("still lets a valid version be pulled by changing its status", async () => {
    const row = await db.ruleVersion.findFirstOrThrow({ where: where(), select: { ruleId: true } });
    const key = { ruleId_version: { ruleId: row.ruleId, version: "1.0.0" } };
    expect(await db.ruleVersion.update({ where: key, data: { status: "rejected" }, select: { status: true } })).toEqual({ status: "rejected" });
  });
});
