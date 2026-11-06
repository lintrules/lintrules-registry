import { timingSafeEqual } from "node:crypto";
import { env } from "../../env";

// Vercel Cron sends `Authorization: Bearer $CRON_SECRET`. Without the secret set, nothing is authorized.
export const cronAuthorized = (req: Request) => {
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${env.CRON_SECRET ?? ""}`);
  return Boolean(env.CRON_SECRET) && given.length === expected.length && timingSafeEqual(given, expected);
};
