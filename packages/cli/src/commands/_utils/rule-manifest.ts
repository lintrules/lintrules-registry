import { z } from "zod";

// The fields the CLI shows and checks. The full schema lives in @lintrules/eslint-plugin.
const ruleManifestSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  version: z.string(),
  summary: z.string(),
  languages: z.array(z.string()),
  linters: z.array(z.string()),
  helpers: z.array(z.string()).default([]),
  fixKind: z.enum(["fix", "suggestion", "none"]).default("none"),
  license: z.string(),
});

export { ruleManifestSchema };
