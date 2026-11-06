import { z } from "zod";
import { publicProcedure } from "../../trpc";
import { installDrift } from "../../../installs/install-drift";
import { appError } from "../../../result/app-error";
import { err, ok } from "../../../result/result";
import { orTRPCError } from "../../../result/to-trpc-error";
import { searchDrift as countDrift } from "../../../search/search-drift";
import { searchNamespace } from "../../../search/turbopuffer";

// The nightly drift check. Not part of the CLI contract; only the cron route calls it. `installs` is
// how many rules hold a count the 15-minute install sync should already have corrected.
export const searchDrift = publicProcedure
  .output(z.object({ database: z.number(), index: z.number(), drift: z.number(), installs: z.number() }))
  .query(async ({ ctx }) => {
    const ns = searchNamespace();
    const [rows, installs] = await Promise.all([
      ns ? countDrift(ctx.db, ns) : err(appError("Internal", "search is not configured: set TURBOPUFFER_API_KEY, TURBOPUFFER_REGION and TURBOPUFFER_NAMESPACE")),
      installDrift(ctx.db),
    ]);
    const counted = orTRPCError(rows);
    return orTRPCError(installs.ok ? ok({ ...counted, installs: installs.value.length }) : installs);
  });
