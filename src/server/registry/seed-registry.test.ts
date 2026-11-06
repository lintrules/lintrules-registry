import { randomBytes } from "node:crypto";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { db } from "../db";
import { seedRegistry } from "./seed-registry";

describe.runIf(process.env.RUN_DB)("seedRegistry", () => {
  const owner = `test-${randomBytes(4).toString("hex")}`;
  const root = mkdtempSync(join(tmpdir(), "lintrules-seed-"));
  cpSync(join(import.meta.dirname, "../../../e2e/fixtures/registry/lintrules"), join(root, owner), { recursive: true });
  afterAll(() => rmSync(root, { recursive: true, force: true }));

  it("loads the fixture registry once; a second run inserts nothing", async () => {
    expect(await seedRegistry(db, root)).toMatchObject({ ok: true, value: { inserted: 3, versions: 3, rules: 2 } });
    expect(await seedRegistry(db, root)).toMatchObject({ ok: true, value: { inserted: 0, versions: 3, rules: 2 } });
    expect(await db.ruleVersion.count({ where: { rule: { publisher: { login: owner } } } })).toBe(3);
  });
});
