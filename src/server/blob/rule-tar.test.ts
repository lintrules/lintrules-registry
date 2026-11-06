import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { packRuleTar, unpackRuleTar } from "./rule-tar";

const files = [
  { path: "rule.yml", content: "rule:\n  pattern: foo\n" },
  { path: "fixtures/invalid/a.ts", content: "const s = \"é\";\n" },
  { path: `fixtures/${"deep/".repeat(25)}long-name.ts`, content: "" },
];

it("packs the same files to the same bytes whatever their order, and unpacks them", () => {
  const a = packRuleTar(files);
  const b = packRuleTar([...files].reverse());
  if (!a.ok || !b.ok) throw new Error("pack failed");
  expect(Buffer.from(a.value).equals(Buffer.from(b.value))).toBe(true);
  const back = unpackRuleTar(a.value);
  expect(back.ok && [...back.value].sort((x, y) => x.path.localeCompare(y.path))).toEqual([...files].sort((x, y) => x.path.localeCompare(y.path)));
});

it("writes an archive the system tar can list", () => {
  const packed = packRuleTar(files);
  if (!packed.ok) throw new Error("pack failed");
  const dir = mkdtempSync(join(tmpdir(), "rule-tar-"));
  writeFileSync(join(dir, "r.tar"), packed.value);
  const listed = execFileSync("tar", ["-tf", join(dir, "r.tar")], { encoding: "utf8" }).trim().split("\n").sort();
  rmSync(dir, { recursive: true, force: true });
  expect(listed).toEqual(files.map((f) => f.path).sort());
});

it("refuses a header whose checksum does not match", () => {
  const packed = packRuleTar(files);
  if (!packed.ok) throw new Error("pack failed");
  const broken = new Uint8Array(packed.value);
  broken[0] = broken[0]! ^ 1;
  expect(unpackRuleTar(broken)).toMatchObject({ ok: false, error: { _tag: "Internal" } });
});
