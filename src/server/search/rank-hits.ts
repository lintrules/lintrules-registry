// Re-sorts text matches by score times ln(installs + 2): a popular rule wins a near tie, but a rule
// with ten times the installs gains only about a factor of three, so it never beats a much better
// match. ln(2) keeps a rule with no installs at a positive score.
export const rankHits = <T extends { score: number; installs: number; ref: string }>(hits: readonly T[], limit: number) =>
  hits
    .map((h) => ({ hit: h, rank: h.score * Math.log(h.installs + 2) }))
    .toSorted((a, b) => b.rank - a.rank || (a.hit.ref < b.hit.ref ? -1 : 1))
    .slice(0, limit)
    .map((r) => r.hit);
