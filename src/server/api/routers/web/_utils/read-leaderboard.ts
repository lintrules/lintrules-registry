import type { PrismaClient } from "@prisma/client";
import type { z } from "zod";
import { dbFailure } from "../../../../registry/db-failure";
import type { AppError } from "../../../../result/app-error";
import { fromPromise } from "../../../../result/from-promise";
import { err, ok, type Result } from "../../../../result/result";
import { listedRules } from "../../../../search/listed-rules";
import { normalizeQuery } from "../../../../search/normalize-query";
import { searchRules } from "../../../../search/search-rules";
import type { searchNamespace } from "../../../../search/turbopuffer";
import type { leaderboardSchema } from "../leaderboard.schema";
import { utcDay } from "./utc-day";
import { weekInstalls } from "./week-installs";

const LIMIT = 25;

type Input = z.output<typeof leaderboardSchema.input>;
type Candidate = { id: string; owner: string; repo: string; name: string; summary: string; verified: boolean; installs: number; createdAt: Date };

const listed = async (db: PrismaClient, page: Parameters<typeof listedRules>[1]): Promise<Result<Candidate[], AppError>> => {
  const found = await listedRules(db, page);
  if (!found.ok) return found;
  return ok(found.value.rules.map((r) => ({ ...r, summary: r.manifest.summary })));
};

// Search hits, in search's order, with the ids and dates the tabs sort by.
const searched = async (db: PrismaClient, ns: ReturnType<typeof searchNamespace>, q: string) => {
  const found = await searchRules(db, ns, { q, limit: LIMIT });
  if (!found.ok) return found;
  const hits = found.value.results;
  if (hits.length === 0) return ok({ rules: [] as Candidate[], partial: found.value.partial });
  const rows = await fromPromise(
    db.rule.findMany({
      where: { OR: hits.map((h) => ({ name: h.name, repo: h.repo, publisher: { login: h.owner } })) },
      select: { id: true, name: true, repo: true, createdAt: true, publisher: { select: { login: true } } },
    }),
  );
  if (!rows.ok) return err(dbFailure("look up search hits", rows.error));
  const byRef = new Map(rows.value.map((r) => [`${r.publisher.login}/${r.repo}/${r.name}`, r]));
  const rules = hits.flatMap((h) => {
    const row = byRef.get(`${h.owner}/${h.repo}/${h.name}`);
    return row ? [{ ...h, id: row.id, createdAt: row.createdAt }] : [];
  });
  return ok({ rules, partial: found.value.partial });
};

// The rules with the most plants over the last seven days. A rule nobody planted this week is not trending.
const trending = async (db: PrismaClient, now: Date) => {
  const top = await fromPromise(
    db.installDay.groupBy({ by: ["ruleId"], where: { day: { gte: utcDay(now, -6) } }, _sum: { count: true }, orderBy: { _sum: { count: "desc" } }, take: LIMIT }),
  );
  if (!top.ok) return err(dbFailure("rank this week's installs", top.error));
  return listed(db, { where: { id: { in: top.value.map((t) => t.ruleId) } }, take: LIMIT });
};

const candidates = async (db: PrismaClient, ns: ReturnType<typeof searchNamespace>, input: Input, now: Date) => {
  const q = normalizeQuery(input.q);
  if (q) return searched(db, ns, q);
  const rules =
    input.sort === "trending"
      ? await trending(db, now)
      : await listed(db, { take: LIMIT, orderBy: input.sort === "new" ? [{ createdAt: "desc" }] : [{ installs: "desc" }] });
  if (!rules.ok) return rules;
  return ok({ rules: rules.value, partial: false });
};

// The home page's board. With words, search picks the rules and All time keeps its ranking; the other
// tabs reorder what search found. Every number is a count the registry keeps.
export const readLeaderboard = async (db: PrismaClient, ns: ReturnType<typeof searchNamespace>, input: Input, now = new Date()) => {
  const found = await candidates(db, ns, input, now);
  if (!found.ok) return found;
  const week = await weekInstalls(db, found.value.rules.map((r) => r.id), now);
  if (!week.ok) return week;
  const rows = found.value.rules.map((r) => ({ ...r, week: week.value.get(r.id) ?? 0 }));
  const sorted =
    input.sort === "trending"
      ? rows.toSorted((a, b) => b.week - a.week || b.installs - a.installs)
      : input.sort === "new"
        ? rows.toSorted((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        : rows;
  return ok({
    rows: sorted.map((r) => ({ owner: r.owner, repo: r.repo, name: r.name, summary: r.summary, verified: r.verified, installs: r.installs, week: r.week })),
    partial: found.value.partial,
  });
};
