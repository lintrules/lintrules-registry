import { webProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readTotals } from "./_utils/read-totals";
import { totalsSchema } from "./totals.schema";

export const totals = webProcedure
  .input(totalsSchema.input)
  .output(totalsSchema.output)
  .query(async ({ ctx }) => orTRPCError(await readTotals(ctx.db)));
