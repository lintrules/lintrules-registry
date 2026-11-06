import type { listedRules } from "./listed-rules";

type Listed = Extract<Awaited<ReturnType<typeof listedRules>>, { ok: true }>["value"]["rules"][number];

// The Turbopuffer row for one listed rule. `name` is the rule id split on hyphens so each word is a
// BM25 token; `synced_at` lets a full reindex delete rows it did not rewrite.
export const toSearchRow = (rule: Listed, syncedAt: number) => ({
  id: rule.id,
  ref: `${rule.owner}/${rule.repo}/${rule.name}`,
  name: rule.name.split("-").join(" "),
  slug: rule.name,
  summary: rule.manifest.summary,
  tags: rule.manifest.tags,
  libraries: rule.manifest.libraries,
  linters: rule.manifest.linters,
  owner: rule.owner,
  repo: rule.repo,
  verified: rule.verified,
  fix_kind: rule.manifest.fixKind,
  installs: rule.installs,
  synced_at: syncedAt,
});
