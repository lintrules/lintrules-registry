import { publicProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readPublishedRule } from "./_utils/read-published-rule";
import { resolveRuleSchema } from "./resolve-rule.schema";

export const resolveRule = publicProcedure
  .input(resolveRuleSchema.input)
  .output(resolveRuleSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readPublishedRule(ctx.db, input.owner, input.name, input.version)));
