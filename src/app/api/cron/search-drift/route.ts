import { timingSafeEqual } from "node:crypto";
import { cronRouter } from "~/server/api/routers/cron";
import { createTRPCContext } from "~/server/api/trpc";
import { fromPromise } from "~/server/result/from-promise";
import { env } from "~/env";

// Vercel Cron calls this nightly with `Authorization: Bearer $CRON_SECRET`. It answers 200 when the
// index holds one row per listed rule and 500 otherwise, so a failed run shows in Vercel's cron log.
// Fix drift with `pnpm search:reindex`.
const authorized = (req: Request) => {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET ?? ""}`);
  return Boolean(env.CRON_SECRET) && given.length === expected.length && timingSafeEqual(given, expected);
};

export const GET = async (req: Request) => {
  if (!authorized(req)) return Response.json({ error: "unauthorized" }, { status: 401 });
  const counted = await fromPromise(cronRouter.createCaller(createTRPCContext()).searchDrift());
  if (!counted.ok) return Response.json({ error: counted.error instanceof Error ? counted.error.message : "drift check failed" }, { status: 503 });
  return Response.json(counted.value, { status: counted.value.drift === 0 ? 200 : 500, headers: { "cache-control": "no-store" } });
};
