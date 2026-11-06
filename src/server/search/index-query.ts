import type { z } from "zod";
import type { searchInputSchema } from "./search-input-schema";

type Input = z.output<typeof searchInputSchema>;

// Text matches fetched for re-ranking by installs; the rest of a search is filters.
const CANDIDATES = 100;
const ATTRIBUTES = ["ref", "slug", "summary", "owner", "repo", "verified", "installs", "fix_kind", "linters", "tags", "libraries"];
// Turbopuffer allows one edit from 6 characters and two from 9; shorter queries must match exactly.
const TYPO_TOLERANCE = [
  { min_query_chars: 6, distance: 1 },
  { min_query_chars: 9, distance: 2 },
];

const bm25 = (field: string, query: string) => [field, "BM25", query, { last_as_prefix: true }];

const filtersOf = (input: Input) => {
  const all = [
    ...(input.owner ? [["owner", "Eq", input.owner]] : []),
    ...(input.library ? [["libraries", "ContainsAny", [input.library]]] : []),
    ...(input.tag ? [["tags", "ContainsAny", [input.tag]]] : []),
    ...(input.linter ? [["linters", "ContainsAny", [input.linter]]] : []),
    ...(input.verified === undefined ? [] : [["verified", "Eq", input.verified]]),
    ...(input.fixKind ? [["fix_kind", "Eq", input.fixKind]] : []),
  ];
  return all.length === 0 ? {} : { filters: all.length === 1 ? all[0] : ["And", all] };
};

// One request: BM25 over name x3, tags and libraries x2 and summary, the last word a prefix, and the
// names within a typo of the whole query. Fuzzy is case-sensitive since slugs and queries are
// lowercase; that measured 3 to 4 times faster at 1,000,000 rules.
export const indexQuery = (query: string, input: Input) => {
  const filters = filtersOf(input);
  if (!query) return { queries: [{ rank_by: ["installs", "desc"], top_k: input.limit, include_attributes: ATTRIBUTES, ...filters }] };
  const slug = query.split(" ").join("-");
  const text = ["Sum", [["Product", 3, bm25("name", query)], ["Product", 2, bm25("tags", query)], ["Product", 2, bm25("libraries", query)], bm25("summary", query)]];
  const fuzzy = ["slug", "Fuzzy", slug, { max_edit_distance: TYPO_TOLERANCE, case_sensitive: true }];
  return {
    queries: [
      { rank_by: text, top_k: CANDIDATES, include_attributes: ATTRIBUTES, ...filters },
      ...(slug.length >= TYPO_TOLERANCE[0]!.min_query_chars ? [{ rank_by: fuzzy, top_k: CANDIDATES, include_attributes: ATTRIBUTES, ...filters }] : []),
    ],
  };
};
