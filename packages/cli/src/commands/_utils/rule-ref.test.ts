import { expect, it } from "vitest";
import { parseRuleRef } from "./rule-ref.js";

it.each([
  ["lintrules/lintrules", { kind: "registry", owner: "lintrules", repo: "lintrules", rule: undefined, version: undefined }],
  ["lintrules/lintrules/no-em-dash", { kind: "registry", owner: "lintrules", repo: "lintrules", rule: "no-em-dash", version: undefined }],
  ["acme/house.rules/rule@1.2.0", { kind: "registry", owner: "acme", repo: "house.rules", rule: "rule", version: "1.2.0" }],
  ["Acme/Rules/rule", { kind: "registry", owner: "acme", repo: "rules", rule: "rule", version: undefined }],
  ["./rules/mine", { kind: "path", path: "./rules/mine" }],
  ["../shared/rule", { kind: "path", path: "../shared/rule" }],
  ["C:\\rules\\mine", { kind: "path", path: "C:\\rules\\mine" }],
  ["Bad Name", null],
  ["acme/rules@1.2.0", null],
  ["acme/rules/rule@latest", null],
  ["./rules/a@b", { kind: "path", path: "./rules/a@b" }],
])("parses %j", (ref, expected) => {
  expect(parseRuleRef(ref)).toEqual(expected);
});
