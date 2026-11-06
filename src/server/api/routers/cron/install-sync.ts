import { z } from "zod";
import { publicProcedure } from "../../trpc";
import { syncInstalls } from "../../../installs/sync-installs";
import { orTRPCError } from "../../../result/to-trpc-error";
import { searchNamespace } from "../../../search/turbopuffer";

// The 15-minute install sync. Not part of the CLI contract; only the cron route calls it.
export const installSync = publicProcedure
  .output(z.object({ updated: z.number(), indexed: z.number() }))
  .mutation(async ({ ctx }) => orTRPCError(await syncInstalls(ctx.db, searchNamespace())));
