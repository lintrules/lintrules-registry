import { publicProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readRuleInfo } from "./_utils/read-rule-info";
import { getRuleSchema } from "./get-rule.schema";

export const getRule = publicProcedure
  .input(getRuleSchema.input)
  .output(getRuleSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readRuleInfo(ctx.db, input.owner, input.name, input.version)));
