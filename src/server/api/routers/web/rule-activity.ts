import { webProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readRuleActivity } from "./_utils/read-rule-activity";
import { ruleActivitySchema } from "./rule-activity.schema";

export const ruleActivity = webProcedure
  .input(ruleActivitySchema.input)
  .output(ruleActivitySchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readRuleActivity(ctx.db, input)));
