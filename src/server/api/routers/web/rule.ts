import { webProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readRulePage } from "./_utils/read-rule-page";
import { ruleSchema } from "./rule.schema";

export const rule = webProcedure
  .input(ruleSchema.input)
  .output(ruleSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readRulePage(ctx.db, input)));
