// The validator's conventions: `// expect` marks a line the rule must report, and <name>.fixed.<ext>
// holds what autofix must leave behind.
const MARKER = /\s*\/\/ expect\b.*$/;
const LINTABLE = /\.[cm]?[jt]sx?$/;
const FIXED = /\.fixed\.[cm]?[jt]sx?$/;
const MAX_LINES = 40;

const linesOf = (content: string) => content.replace(/\n$/, "").split("\n").slice(0, MAX_LINES);

// What "Weeds it pulls" shows: how many fixtures the rule ships, and its first invalid fixture
// before and after autofix, with the reported lines and the lines autofix changed flagged.
export const ruleFixtures = (files: readonly { path: string; content: string }[]) => {
  const group = (kind: "valid" | "invalid") =>
    files.filter((f) => f.path.startsWith(`fixtures/${kind}/`) && LINTABLE.test(f.path) && !FIXED.test(f.path)).toSorted((a, b) => a.path.localeCompare(b.path));
  const invalid = group("invalid");
  const valid = group("valid");
  const first = invalid[0];
  if (!first) return { invalid: 0, valid: valid.length, example: null };
  const before = linesOf(first.content).map((line) => ({ text: line.replace(MARKER, ""), flagged: MARKER.test(line) }));
  const fixedPath = first.path.replace(/(\.[cm]?[jt]sx?)$/, ".fixed$1");
  const fixed = files.find((f) => f.path === fixedPath);
  const kept = new Set(before.map((l) => l.text));
  const after = fixed ? linesOf(fixed.content).map((line) => ({ text: line.replace(MARKER, ""), flagged: !kept.has(line.replace(MARKER, "")) })) : null;
  return {
    invalid: invalid.length,
    valid: valid.length,
    example: { path: first.path.slice("fixtures/".length), weeds: before.filter((l) => l.flagged).length, before, after },
  };
};
