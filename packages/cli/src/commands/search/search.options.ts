import { cliInput } from "../../core/run/cli-input.js";

const searchOptions = cliInput.define({
  usage: "lintrules search [words...] [--library <name>] [--tag <tag>] [--linter <linter>] [--owner <owner>] [--fix-kind <kind>] [--verified] [--limit <n>] [--json]",
  args: { words: (z) => z.array(z.string()).default([]) },
  flags: {
    library: { flag: "--library <name>", help: "only rules that list this library, such as vitest", schema: (z) => z.string().min(1).max(64).optional() },
    tag: { flag: "--tag <tag>", help: "only rules with this tag", schema: (z) => z.string().min(1).max(64).optional() },
    linter: { flag: "--linter <linter>", help: "only rules that run on this linter: eslint or oxlint", schema: (z) => z.string().min(1).max(64).optional() },
    owner: {
      flag: "--owner <owner>",
      help: "only rules from this GitHub owner",
      schema: (z) => z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "--owner takes a GitHub owner such as lintrules").optional(),
    },
    fixKind: { flag: "--fix-kind <kind>", help: "only rules whose fix is fix, suggestion or none", schema: (z) => z.enum(["fix", "suggestion", "none"]).optional() },
    verified: { flag: "--verified", help: "only rules from verified gardeners", schema: (z) => z.boolean().default(false) },
    limit: { flag: "--limit <n>", help: "how many rules to show, 1 to 50 (default 20)", schema: (z) => z.coerce.number().int().min(1).max(50).default(20) },
    json: { flag: "--json", help: "print the results as JSON", schema: (z) => z.boolean().default(false) },
  },
});

export { searchOptions };
