import type { Prisma, PrismaClient } from "@prisma/client";
import type { z } from "zod";
import { dbFailure } from "../registry/db-failure";
import { fromPromise } from "../result/from-promise";
import { err, ok } from "../result/result";
import { listedRules } from "./listed-rules";
import { rankHits } from "./rank-hits";
import type { searchInputSchema } from "./search-input-schema";

type Filters = Omit<z.output<typeof searchInputSchema>, "q" | "limit">;

const CANDIDATES = 100;

const valid = (manifest: Prisma.JsonFilter<"RuleVersion">): Prisma.RuleWhereInput => ({ versions: { some: { status: "valid", manifest } } });

const filterWhere = (f: Filters, verifiedLogins: readonly string[]): Prisma.RuleWhereInput[] => [
  ...(f.owner ? [{ publisher: { login: f.owner } }] : []),
  ...(f.library ? [valid({ path: ["libraries"], array_contains: [f.library] })] : []),
  ...(f.tag ? [valid({ path: ["tags"], array_contains: [f.tag] })] : []),
  ...(f.linter ? [valid({ path: ["linters"], array_contains: [f.linter] })] : []),
  ...(f.fixKind ? [valid({ path: ["fixKind"], equals: f.fixKind })] : []),
  ...(f.verified ? [{ publisher: { login: { in: [...verifiedLogins] } } }] : []),
];

// Every word must match, the last as a prefix, as search-as-you-type does on the index.
const tsQuery = (words: readonly string[]) => words.map((w, i) => (i === words.length - 1 ? `${w}:*` : w)).join(" & ");

const matches = (text: string, words: readonly string[]) => {
  const tokens = text.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  return words.every((w, i) => tokens.some((t) => (i === words.length - 1 ? t.startsWith(w) : t === w)));
};

// The fallback when the index is down or not configured: Postgres full-text on the rule name and
// the newest summary. It has no typo tolerance, so its answers may be partial.
export const searchPostgres = async (db: PrismaClient, query: string, filters: Filters, limit: number) => {
  const words = query.split(" ").filter(Boolean);
  const text: Prisma.RuleWhereInput[] = words.length
    ? [{ OR: [{ name: { search: tsQuery(words) } }, { versions: { some: { status: "valid", summary: { search: tsQuery(words) } } } }] }]
    : [];
  const gardeners = filters.verified ? await fromPromise(db.gardener.findMany({ where: { verifiedAt: { not: null } }, select: { login: true }, take: 10_000 })) : ok([]);
  if (!gardeners.ok) return err(dbFailure("list verified gardeners", gardeners.error));
  const where = { AND: [...text, ...filterWhere(filters, gardeners.value.map((g) => g.login))] };
  const found = await listedRules(db, { where, take: CANDIDATES, orderBy: [{ installs: "desc" }] });
  if (!found.ok) return found;
  const hits = found.value.rules.map((r) => ({
    ref: `${r.owner}/${r.repo}/${r.name}`,
    installs: r.installs,
    score: words.length ? (matches(r.name, words) ? 3 : 0) + (matches(r.manifest.summary, words) ? 1 : 0) || 1 : 1,
    hit: {
      owner: r.owner,
      repo: r.repo,
      name: r.name,
      summary: r.manifest.summary,
      verified: r.verified,
      installs: r.installs,
      fixKind: r.manifest.fixKind,
      linters: r.manifest.linters,
      tags: r.manifest.tags,
      libraries: r.manifest.libraries,
    },
  }));
  return ok(rankHits(hits, limit).map((h) => h.hit));
};
