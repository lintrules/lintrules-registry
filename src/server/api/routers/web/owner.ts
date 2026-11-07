import { webProcedure } from "../../trpc";
import { orTRPCError } from "../../../result/to-trpc-error";
import { readOwnerPage } from "./_utils/read-owner-page";
import { ownerSchema } from "./owner.schema";

export const owner = webProcedure
  .input(ownerSchema.input)
  .output(ownerSchema.output)
  .query(async ({ ctx, input }) => orTRPCError(await readOwnerPage(ctx.db, input.owner)));
