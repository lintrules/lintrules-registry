import { publicProcedure } from "../../trpc";
import { gardenerStatus } from "../../../gardeners/gardener-status";
import { countPlant } from "../../../installs/count-plant";
import { orTRPCError } from "../../../result/to-trpc-error";
import { resolveRepoRules } from "./_utils/resolve-repo-rules";
import { resolveRuleSchema } from "./resolve-rule.schema";

// The gardener lookup runs beside the resolve, so it adds no wait on the commit path. A call the CLI
// marks as a plant (sent after it wrote the files) also counts an install of each rule it returns.
export const resolveRule = publicProcedure
  .input(resolveRuleSchema.input)
  .output(resolveRuleSchema.output)
  .query(async ({ ctx, input }) => {
    const [resolved, gardener] = await Promise.all([resolveRepoRules(ctx.db, input), gardenerStatus(ctx.db, input.owner)]);
    const found = orTRPCError(resolved);
    if (input.plant) orTRPCError(await countPlant(ctx.db, { owner: input.owner, repo: input.repo, names: found.rules.map((r) => r.name), project: input.plant.project }));
    return { ...found, gardener };
  });
