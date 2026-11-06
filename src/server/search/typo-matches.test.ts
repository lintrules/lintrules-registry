import { expect, it } from "vitest";
import { typoMatches } from "./typo-matches";

const row = (slug: string, $dist: number, summary = "") => ({ ref: `a/${slug}`, slug, summary, $dist });

it("puts names a typo away above BM25 hits when a word matched nothing", () => {
  const text = [row("no-em-dash", 27), row("no-floating-promises-lite", 24)];
  const merged = typoMatches("no promse", text, [row("no-floating-promises-lite", 1)]);
  expect(merged.toSorted((a, b) => b.score - a.score).map((r) => r.slug)).toEqual(["no-floating-promises-lite", "no-em-dash"]);
});

it("adds a near name that BM25 missed entirely", () => {
  expect(typoMatches("prefer stbu", [], [row("prefer-stub-env", 1)]).map((r) => [r.slug, r.score])).toEqual([["prefer-stub-env", 1]]);
});

it("trusts BM25 when every word matched, the last as a prefix", () => {
  const text = [row("no-em-dash", 10), row("dash-counter", 5, "every em dash")];
  const merged = typoMatches("em da", text, [row("dash-counter", 1)]);
  expect(merged.map((r) => [r.slug, r.score])).toEqual([
    ["no-em-dash", 10],
    ["dash-counter", 5],
  ]);
});
