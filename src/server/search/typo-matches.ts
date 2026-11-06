type Row = {
  readonly ref: string;
  readonly $dist: number;
  readonly slug: string;
  readonly summary: string;
  readonly tags?: readonly string[] | null | undefined;
  readonly libraries?: readonly string[] | null | undefined;
};

const tokens = (r: Row) => [r.slug, r.summary, ...(r.tags ?? []), ...(r.libraries ?? [])].join(" ").toLowerCase().split(/[^\p{L}\p{N}]+/u);

// A query word that no BM25 hit contains is taken as a typo: then names within a typo of the whole
// query rank above every BM25 hit, so "no-promse" finds no-floating-promises-lite first although
// "no" alone matches many rules. When every word matched, BM25 is trusted and near names dropped.
export const typoMatches = <T extends Row>(query: string, text: readonly T[], fuzzy: readonly T[]) => {
  const seen = [...new Set(text.flatMap(tokens))];
  const words = query.split(" ");
  const typo =
    fuzzy.length > 0 &&
    words.some((w, i) => !seen.some((t) => t === w || (i === words.length - 1 && t.startsWith(w)) || (w.length >= 4 && t.length >= 4 && (t.startsWith(w) || w.startsWith(t)))));
  const top = Math.max(0, ...text.map((r) => r.$dist));
  const near = new Set(typo ? fuzzy.map((r) => r.ref) : []);
  const scored = text.map((r) => ({ ...r, score: r.$dist + (near.has(r.ref) ? top : 0) }));
  const added = typo ? fuzzy.filter((r) => !text.some((t) => t.ref === r.ref)).map((r) => ({ ...r, score: top || 1 })) : [];
  return [...scored, ...added];
};
