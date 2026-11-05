import { mkdtempSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ruleFolder } from "./rule-files.js";

describe("ruleFolder", () => {
  it("hashes files the same regardless of order", () => {
    const a = { path: "a.yml", content: "1" };
    const b = { path: "b/c.js", content: "2" };
    expect(ruleFolder.hash([a, b])).toBe(ruleFolder.hash([b, a]));
    expect(ruleFolder.hash([a, b])).toMatch(/^sha256-[0-9a-f]{64}$/);
    expect(ruleFolder.hash([a, { ...b, content: "3" }])).not.toBe(ruleFolder.hash([a, b]));
  });

  it("writes and reads back the same files", async () => {
    const dir = join(mkdtempSync(join(tmpdir(), "lintrules-")), "rule");
    const written = [{ path: "lintrule.json", content: "{}" }, { path: "fixtures/valid/a.ts", content: "x" }];
    expect((await ruleFolder.write(dir, written)).ok).toBe(true);
    const read = await ruleFolder.read(dir);
    expect(read.ok && ruleFolder.hash(read.value)).toBe(ruleFolder.hash(written));
  });

  it.each(["../escape.js", "/etc/passwd", "a/../../b", "a\\..\\b", ""])("refuses to write %j outside the rule folder", async (path) => {
    const root = mkdtempSync(join(tmpdir(), "lintrules-"));
    const r = await ruleFolder.write(join(root, "rule"), [{ path, content: "x" }]);
    expect(r).toMatchObject({ ok: false, error: { code: "rule.unsafe_path" } });
    expect(readdirSync(root)).toEqual([]);
  });
});
