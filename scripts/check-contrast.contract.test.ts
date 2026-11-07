import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { ogPalette } from "../src/styles/og-palette";

const css = readFileSync(join(import.meta.dirname, "..", "src/styles/globals.css"), "utf8");
const block = (selector: string) => css.split(`${selector} {`)[1]!.split("}")[0]!;
const tokens = (text: string) => Object.fromEntries([...text.matchAll(/--([a-z-]+):\s*(#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]));
const light = tokens(block(":root"));
const modes = { paper: light, "night soil": { ...light, ...tokens(block(".dark")) } };

const channel = (hex: string, i: number) => {
  const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const luminance = (hex: string) => 0.2126 * channel(hex, 0) + 0.7152 * channel(hex, 1) + 0.0722 * channel(hex, 2);
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

// Every text token on every surface it is drawn on, held to WCAG AA for body text.
const PAIRS = [
  ["foreground", "background"],
  ["foreground", "card"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["primary", "background"],
  ["primary", "card"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["popover-foreground", "popover"],
  ["destructive-foreground", "destructive"],
  ["link", "background"],
  ["link", "card"],
  ["ink", "leaf"],
  ["ink", "sprout"],
  ["ink", "weed"],
] as const;

it.each(Object.entries(modes).flatMap(([mode, t]) => PAIRS.map(([fg, bg]) => [mode, fg, bg, t] as const)))(
  "%s: %s on %s is at least 4.5:1",
  (_mode, fg, bg, t) => {
    expect(contrast(t[fg]!, t[bg]!)).toBeGreaterThanOrEqual(4.5);
  },
);

it("the OpenGraph palette matches the paper tokens", () => {
  for (const [token, hex] of Object.entries(ogPalette)) expect([token, hex]).toEqual([token, light[token]]);
});
