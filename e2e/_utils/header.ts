export type Os = "linux" | "windows";

// Every e2e file starts with `export const e2e = {...} satisfies E2eHeader`, a plain literal the
// coverage contract test reads from disk. "linux" also means macOS when run locally.
export type E2eHeader = {
  readonly os: readonly Os[];
  readonly paths: readonly string[];
  readonly covers: readonly string[];
};
