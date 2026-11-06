import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { env } from "../../../../env";
import { db } from "../../../db";
import { publishVersion } from "../../../registry/publish-version";
import { ruleHash } from "../../../registry/rule-hash";
import { testRuleFiles } from "../../../registry/test-rule-files.fixture";
import { cliCaller } from "../../caller.fixture";

describe.runIf(process.env.RUN_DB)("resolveRule against Postgres", () => {
  const owner = `test-${randomBytes(4).toString("hex")}`;
  const publish = async (name: string, version: string, status: "valid" | "pending") => {
    const published = await publishVersion(db, { owner, name, version, status, files: testRuleFiles(owner, name, version) });
    expect(published).toMatchObject({ ok: true, value: { inserted: true } });
  };

  beforeAll(async () => {
    await publish("staged", "1.0.0", "valid");
    await publish("staged", "1.1.0", "pending");
    await publish("tampered", "1.0.0", "valid");
  });

  it("serves the newest valid version and hides a pending one", async () => {
    const latest = await cliCaller().resolveRule({ owner, name: "staged" });
    expect(latest.version).toBe("1.0.0");
    expect(ruleHash(latest.files)).toBe(latest.hash);
    await expect(cliCaller().resolveRule({ owner, name: "staged", version: "1.1.0" })).rejects.toMatchObject({
      code: "NOT_FOUND",
      message: `${owner}/staged@1.1.0 is not in the registry. Published versions: 1.0.0.`,
    });
  });

  it("answers NOT_FOUND for a rule nobody published", async () => {
    await expect(cliCaller().resolveRule({ owner, name: "nothing" })).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("withholds the files of a tampered blob, so the CLI's hash check refuses it", async () => {
    const row = await db.ruleVersion.findFirstOrThrow({
      where: { version: "1.0.0", rule: { name: "tampered", publisher: { login: owner } } },
      select: { blobKey: true, hash: true },
    });
    writeFileSync(join(resolve(env.LINTRULES_BLOB_DIR), row.blobKey), "not the bytes that were stored");
    const served = await cliCaller().resolveRule({ owner, name: "tampered" });
    expect(served.hash).toBe(row.hash);
    expect(served.files).toEqual([]);
    expect(ruleHash(served.files)).not.toBe(served.hash);
  });
});
