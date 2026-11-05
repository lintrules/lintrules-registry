const HELPERS: Readonly<Record<string, string>> = {
  comments: "the file's comments",
  typeOf: "TypeScript types",
  fileExists: "whether files exist in this project",
};
const FIXES = { fix: "rewrites code with --fix", suggestion: "offers a fix in the editor" } as const;

// What a rule can touch, from its manifest and files, shown before anything is written.
const describeRule = (rule: {
  readonly files: readonly { path: string }[];
  readonly manifest: { linters: readonly string[]; helpers: readonly string[]; fixKind: "fix" | "suggestion" | "none"; license: string; summary: string };
}) => {
  const runsCode = rule.files.some((f) => f.path === "check.js");
  const reads = rule.manifest.helpers.map((h) => HELPERS[h] ?? h);
  return [
    rule.manifest.summary,
    runsCode ? `runs code: check.js, in a sandbox with no file, network or clock access` : "runs code: no, pattern only",
    ...(reads.length ? [`reads: ${reads.join(", ")}`] : []),
    `linters: ${rule.manifest.linters.join(", ")}`,
    `fix: ${rule.manifest.fixKind === "none" ? "none" : FIXES[rule.manifest.fixKind]}`,
    `license: ${rule.manifest.license}`,
  ];
};

export { describeRule };
