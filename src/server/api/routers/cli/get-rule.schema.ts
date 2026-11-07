import { z } from "zod";
import { repoRefSchema } from "../_utils/repo-ref-schema";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");
const semver = z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "use a semver version such as 1.2.0");

export const getRuleSchema = {
  input: z.object({ owner: repoRefSchema.owner, repo: repoRefSchema.repo, rule: slug, version: semver.optional() }),
  output: z.object({
    owner: z.string(),
    repo: z.string(),
    rule: z.string(),
    version: z.string(),
    hash: z.string(),
    publishedAt: z.string(),
    installs: z.number(),
    verified: z.boolean(),
    manifest: z.object({
      id: z.string(),
      summary: z.string(),
      guards: z.string(),
      languages: z.array(z.string()),
      linters: z.array(z.string()),
      helpers: z.array(z.string()),
      fixKind: z.enum(["fix", "suggestion", "none"]),
      license: z.string(),
      tags: z.array(z.string()),
      libraries: z.array(z.string()),
    }),
    // Paths only: what the rule ships, so a reader can see whether it runs code before installing.
    files: z.array(z.object({ path: z.string() })),
    versions: z.array(z.string()),
  }),
};
