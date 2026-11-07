import { z } from "zod";
import { indexResultSchema } from "../../../indexing/index-commit";
import { repoRefSchema } from "../_utils/repo-ref-schema";

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "use lowercase letters, digits and dashes");
const semver = z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/, "use a semver version such as 1.2.0");

export const resolveRuleSchema = {
  // No rule means every rule in the repo. No sha means the head of the default branch.
  // `plant` marks a call the CLI makes after it installed the rules, naming the project by a hash.
  input: z.object({
    owner: repoRefSchema.owner,
    repo: repoRefSchema.repo,
    rule: slug.optional(),
    version: semver.optional(),
    sha: repoRefSchema.sha.optional(),
    plant: z.object({ project: z.string().regex(/^[0-9a-f]{64}$/, "use the sha256 hex of the project's lintrules.lock path") }).optional(),
  }),
  output: z.object({
    owner: z.string(),
    repo: z.string(),
    sha: z.string(),
    // False when the registry has never indexed this commit: call indexRule, then resolve again with this sha.
    indexed: z.boolean(),
    rules: z.array(
      z.object({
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
    ),
    rejected: z.array(indexResultSchema),
    // Whether the owner's GitHub id holds a badge. The CLI asks a second yes when it does not.
    gardener: z.object({ login: z.string(), verified: z.boolean() }),
  }),
};
