import { z } from "zod";
import { ruleRefSchema } from "./_utils/rule-ref-schema";

const line = z.object({ text: z.string(), flagged: z.boolean() });

export const ruleSchema = {
  input: ruleRefSchema,
  output: z.object({
    owner: z.string(),
    repo: z.string(),
    rule: z.string(),
    summary: z.string(),
    guards: z.string(),
    // The newest valid version; `versions` lists every valid one, newest first.
    version: z.string(),
    versions: z.array(z.object({ version: z.string(), hash: z.string(), publishedAt: z.string() })),
    firstSeen: z.string(),
    installs: z.number(),
    week: z.number(),
    verified: z.boolean(),
    fixKind: z.enum(["fix", "suggestion", "none"]),
    languages: z.array(z.string()),
    linters: z.array(z.string()),
    libraries: z.array(z.string()),
    tags: z.array(z.string()),
    helpers: z.array(z.string()),
    runsCheck: z.boolean(),
    // The linters the registry ran the fixtures in when it listed this version.
    checks: z.array(z.object({ linter: z.string(), passed: z.boolean() })),
    fixtures: z.object({
      invalid: z.number(),
      valid: z.number(),
      example: z.object({ path: z.string(), weeds: z.number(), before: z.array(line), after: z.array(line).nullable() }).nullable(),
    }),
  }),
};
