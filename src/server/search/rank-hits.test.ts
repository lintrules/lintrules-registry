import { describe, expect, it } from "vitest";
import { rankHits } from "./rank-hits";

const hit = (ref: string, score: number, installs: number) => ({ ref, score, installs });
const order = (hits: Parameters<typeof rankHits>[0]) => rankHits(hits, 10).map((h) => h.ref);

// BM25 scores Turbopuffer gave the search garden for "em dash": no-em-dash matches both words in its
// name, dash-counter only in its summary.
const EM_DASH = { noEmDash: 10.017, dashCounter: 5.0711 };

describe("rankHits", () => {
  it("keeps text order when installs are equal", () => {
    expect(order([hit("a/second", 4, 0), hit("a/first", 9, 0), hit("a/third", 1, 0)])).toEqual(["a/first", "a/second", "a/third"]);
  });

  it("lets installs break a tie, then the ref", () => {
    expect(order([hit("a/quiet", 5, 0), hit("a/popular", 5, 40), hit("a/b-tie", 5, 0)])).toEqual(["a/popular", "a/b-tie", "a/quiet"]);
  });

  it("never lets installs carry a match half as good past the better one", () => {
    for (const installs of [1, 2, 10, 1_000, 1_000_000])
      expect(order([hit("a/dash-counter", EM_DASH.dashCounter, installs), hit("a/no-em-dash", EM_DASH.noEmDash, 0)]), `${installs} installs`).toEqual([
        "a/no-em-dash",
        "a/dash-counter",
      ]);
  });

  it("lets installs win a near tie: 1,000 installs carry a match up to 15% weaker", () => {
    expect(order([hit("a/popular", 8.8, 1_000), hit("a/better", 10, 0)])).toEqual(["a/popular", "a/better"]);
    expect(order([hit("a/popular", 8.6, 1_000), hit("a/better", 10, 0)])).toEqual(["a/better", "a/popular"]);
  });

  it("returns at most the limit", () => {
    expect(rankHits([hit("a/x", 1, 0), hit("a/y", 2, 0), hit("a/z", 3, 0)], 2)).toHaveLength(2);
  });
});
