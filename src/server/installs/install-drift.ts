import type { PrismaClient } from "@prisma/client";
import { ok } from "../result/result";
import { installTotals } from "./install-totals";

// The nightly check: the ids of rules that show an install count the sync should already have corrected.
// Today's plants may still be waiting for the next 15-minute sync, so only earlier days must match.
export const installDrift = async (db: PrismaClient, now = new Date()) => {
  const totals = await installTotals(db, new Date(now.toISOString().slice(0, 10)));
  if (!totals.ok) return totals;
  return ok(totals.value.filter((r) => r.installs < r.settled || r.installs > r.counted).map((r) => r.id));
};
