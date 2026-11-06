// The files of a small valid rule, unique to the owner and version so each test stores its own blob.
export const testRuleFiles = (owner: string, name: string, version: string) => [
  {
    path: "lintrule.json",
    content: JSON.stringify({
      id: name,
      version,
      summary: "A rule for tests.",
      guards: "Nothing.",
      languages: ["TypeScript"],
      linters: ["oxlint"],
      license: "MIT",
    }),
  },
  { path: "rule.yml", content: `rule:\n  pattern: ${owner.replaceAll("-", "_")}_${version.replaceAll(".", "_")}\n` },
];
