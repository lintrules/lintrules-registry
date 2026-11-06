import { describe, expect, it } from "vitest";
import { rankHits } from "./rank-hits";

const hit = (ref: string, score: number, installs: number) => ({ ref, score, installs });

describe("rankHits", () => {
  it("keeps text order when installs are equal, as they are until R4 counts them", () => {
    const hits = [hit("a/second", 4, 0), hit("a/first", 9, 0), hit("a/third", 1, 0)];
    expect(rankHits(hits, 10).map((h) => h.ref)).toEqual(["a/first", "a/second", "a/third"]);
  });

  it("lets installs break a tie, then the ref", () => {
    const hits = [hit("a/quiet", 5, 0), hit("a/popular", 5, 40), hit("a/b-tie", 5, 0)];
    expect(rankHits(hits, 10).map((h) => h.ref)).toEqual(["a/popular", "a/b-tie", "a/quiet"]);
  });

  it("weighs installs by ln(installs + 2)", () => {
    // 10 x ln(2) = 6.93 against 5 x ln(3) = 5.49: one install does not overturn a match twice as good.
    expect(rankHits([hit("a/one-install", 5, 1), hit("a/better", 10, 0)], 10).map((h) => h.ref)).toEqual(["a/better", "a/one-install"]);
    // 10 x ln(2) = 6.93 against 5 x ln(4) = 6.93 + : two installs do.
    expect(rankHits([hit("a/two-installs", 5.01, 2), hit("a/better", 10, 0)], 10).map((h) => h.ref)).toEqual(["a/two-installs", "a/better"]);
  });

  it("returns at most the limit", () => {
    expect(rankHits([hit("a/x", 1, 0), hit("a/y", 2, 0), hit("a/z", 3, 0)], 2)).toHaveLength(2);
  });
});
