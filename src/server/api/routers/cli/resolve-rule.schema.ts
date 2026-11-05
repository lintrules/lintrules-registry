import { z } from "zod";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");
const semver = z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "use a semver version such as 1.2.0");

export const resolveRuleSchema = {
  input: z.object({ owner: slug, name: slug, version: semver.optional() }),
  output: z.object({
    owner: z.string(),
    name: z.string(),
    version: z.string(),
    hash: z.string(),
    manifest: z.object({
      id: z.string(),
      summary: z.string(),
      guards: z.string(),
      languages: z.array(z.string()),
      linters: z.array(z.string()),
      helpers: z.array(z.string()),
      fixKind: z.enum(["fix", "suggestion", "none"]),
      license: z.string(),
    }),
    files: z.array(z.object({ path: z.string(), content: z.string() })),
  }),
};
