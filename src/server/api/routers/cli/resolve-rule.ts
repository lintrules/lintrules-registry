import { publicProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { resolveRepoRules } from "./_utils/resolve-repo-rules";
import { resolveRuleSchema } from "./resolve-rule.schema";

export const resolveRule = publicProcedure
  .input(resolveRuleSchema.input)
  .output(resolveRuleSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await resolveRepoRules(ctx.db, input)));
