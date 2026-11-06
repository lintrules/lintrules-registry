import type { PrismaClient } from "@prisma/client";
import { z } from "zod";
import type { AppError } from "../result/app-error";
import { fromPromise } from "../result/from-promise";
import { err, ok, type Result } from "../result/result";
import { indexQuery } from "./index-query";
import { normalizeQuery } from "./normalize-query";
import { rankHits } from "./rank-hits";
import type { searchInputSchema } from "./search-input-schema";
import { searchPostgres } from "./search-postgres";
import { typoMatches } from "./typo-matches";
import type { searchNamespace } from "./turbopuffer";

type Namespace = NonNullable<ReturnType<typeof searchNamespace>>;
type Input = z.output<typeof searchInputSchema>;
type Found = Extract<Awaited<ReturnType<typeof searchPostgres>>, { ok: true }>["value"];

// Search answers from Postgres instead when the index takes longer than this. Tests of ranking pass
// a longer budget so a slow network does not turn them into tests of the fallback.
const INDEX_BUDGET_MS = 400;

const rowSchema = z.object({
  $dist: z.number().default(0),
  ref: z.string(),
  slug: z.string(),
  summary: z.string(),
  owner: z.string(),
  repo: z.string(),
  verified: z.boolean(),
  installs: z.number(),
  fix_kind: z.enum(["fix", "suggestion", "none"]),
  linters: z.array(z.string()).nullish(),
  tags: z.array(z.string()).nullish(),
  libraries: z.array(z.string()).nullish(),
});
const answerSchema = z.object({ results: z.array(z.object({ rows: z.array(rowSchema).nullish() })) });

const searchIndex = async (ns: Namespace, query: string, input: Input, budgetMs: number) => {
  // The client's own timeout does not cover connecting (an unroutable host took 10 s), so the
  // budget is also a race against an abort signal.
  const signal = AbortSignal.timeout(budgetMs);
  const deadline = new Promise<never>((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }));
  const request = ns.multiQuery(indexQuery(query, input) as Parameters<Namespace["multiQuery"]>[0], { timeout: budgetMs, maxRetries: 0, signal });
  const answered = await fromPromise(Promise.race([request, deadline]));
  if (!answered.ok) return answered;
  const parsed = answerSchema.safeParse(answered.value);
  if (!parsed.success) return err(parsed.error);
  const [text = [], fuzzy = []] = parsed.data.results.map((r) => r.rows ?? []);
  const scored = query ? typoMatches(query, text, fuzzy) : text.map((r) => ({ ...r, score: 1 }));
  const hits = scored.map((r) => ({
    ref: r.ref,
    installs: r.installs,
    score: r.score,
    hit: {
      owner: r.owner,
      repo: r.repo,
      name: r.slug,
      summary: r.summary,
      verified: r.verified,
      installs: r.installs,
      fixKind: r.fix_kind,
      linters: r.linters ?? [],
      tags: r.tags ?? [],
      libraries: r.libraries ?? [],
    },
  }));
  return ok(rankHits(hits, input.limit).map((h) => h.hit));
};

// Turbopuffer answers when it is configured and answers within budget; otherwise Postgres does, and
// the answer says it may be partial. Postgres stays the source of truth either way.
export const searchRules = async (
  db: PrismaClient,
  ns: Namespace | null,
  input: Input,
  budgetMs = INDEX_BUDGET_MS,
): Promise<Result<{ results: Found; source: "index" | "database"; partial: boolean }, AppError>> => {
  const query = normalizeQuery(input.q);
  const indexed = ns ? await searchIndex(ns, query, input, budgetMs) : null;
  if (indexed?.ok) return ok({ results: indexed.value, source: "index", partial: false });
  const fallback = await searchPostgres(db, query, input, input.limit);
  if (!fallback.ok) return fallback;
  return ok({ results: fallback.value, source: "database", partial: true });
};
