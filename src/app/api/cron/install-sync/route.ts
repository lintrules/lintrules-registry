import { cronRouter } from "~/server/api/routers/cron";
import { createTRPCContext } from "~/server/api/trpc";
import { cronAuthorized } from "~/server/cron/cron-authorized";
import { fromPromise } from "~/server/result/from-promise";

// .github/workflows/install-sync.yml calls this every 15 minutes (Hobby crons are daily at most): InstallDay totals go into Rule.installs and the changed
// rules into the search index, in one batch. Plants never write to the index themselves.
export const GET = async (req: Request) => {
  if (!cronAuthorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const synced = await fromPromise(cronRouter.createCaller(createTRPCContext()).installSync());
  if (!synced.ok) return Response.json({ error: synced.error instanceof Error ? synced.error.message : "install sync failed" }, { status: 503 });
  return Response.json(synced.value, { headers: { "cache-control": "no-store" } });
};
