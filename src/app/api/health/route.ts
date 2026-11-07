import { env } from "~/env";

// Liveness for deploys and `pnpm verify:remote`: 200 with the commit this build came from.
export const GET = () => Response.json({ ok: true, sha: env.LINTRULES_COMMIT_SHA }, { headers: { "cache-control": "no-store" } });
