import { z } from "zod";

// The fields of lintrule.json the registry serves; anything else in the file is kept in storage only.
export const ruleManifestSchema = z.object({
  id: z.string(),
  summary: z.string(),
  guards: z.string(),
  languages: z.array(z.string()),
  linters: z.array(z.string()),
  helpers: z.array(z.string()).default([]),
  fixKind: z.enum(["fix", "suggestion", "none"]).default("none"),
  license: z.string(),
});
