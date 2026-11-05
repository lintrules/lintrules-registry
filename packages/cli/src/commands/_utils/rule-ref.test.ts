import { expect, it } from "vitest";
import { parseRuleRef } from "./rule-ref.js";

it.each([
  ["lintrules/no-em-dash", { kind: "registry", owner: "lintrules", name: "no-em-dash", version: undefined }],
  ["acme/rule@1.2.0", { kind: "registry", owner: "acme", name: "rule", version: "1.2.0" }],
  ["./rules/mine", { kind: "path", path: "./rules/mine" }],
  ["../shared/rule", { kind: "path", path: "../shared/rule" }],
  ["C:\\rules\\mine", { kind: "path", path: "C:\\rules\\mine" }],
  ["Bad Name", null],
  ["acme/rule@latest", null],
  ["./rules/a@b", { kind: "path", path: "./rules/a@b" }],
])("parses %j", (ref, expected) => {
  expect(parseRuleRef(ref)).toEqual(expected);
});
