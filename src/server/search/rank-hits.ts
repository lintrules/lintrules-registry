// Each tenfold in installs adds 5% to a hit's text score, so 1,000 installs is worth 15% and a
// million 30%. Installs reorder near ties only: a match 30% better wins against any realistic count.
const INSTALL_WEIGHT = 0.05;

// Re-sorts text matches by score times that install boost, then by ref so equal ranks keep one order.
export const rankHits = <T extends { score: number; installs: number; ref: string }>(hits: readonly T[], limit: number) =>
  hits
    .map((h) => ({ hit: h, rank: h.score * (1 + INSTALL_WEIGHT * Math.log10(1 + h.installs)) }))
    .toSorted((a, b) => b.rank - a.rank || (a.hit.ref < b.hit.ref ? -1 : 1))
    .slice(0, limit)
    .map((r) => r.hit);
