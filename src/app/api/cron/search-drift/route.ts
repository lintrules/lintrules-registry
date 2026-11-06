import { cronRouter } from "~/server/api/routers/cron";
import { createTRPCContext } from "~/server/api/trpc";
import { cronAuthorized } from "~/server/cron/cron-authorized";
import { fromPromise } from "~/server/result/from-promise";

// Vercel Cron calls this nightly. It answers 200 when the index holds one row per listed rule and
// every rule's install count is current, and 500 otherwise, so a failed run shows in Vercel's cron
// log. Fix index drift with `pnpm search:reindex`; install drift means the install sync is not running.
export const GET = async (req: Request) => {
  if (!cronAuthorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const counted = await fromPromise(cronRouter.createCaller(createTRPCContext()).searchDrift());
  if (!counted.ok) return Response.json({ error: counted.error instanceof Error ? counted.error.message : "drift check failed" }, { status: 503 });
  const clean = counted.value.drift === 0 && counted.value.installs === 0;
  return Response.json(counted.value, { status: clean ? 200 : 500, headers: { "cache-control": "no-store" } });
};
