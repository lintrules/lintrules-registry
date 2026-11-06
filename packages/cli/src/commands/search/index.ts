import { searchOptions } from "./search.options.js";
import { callRegistry } from "../../clients/registry-api/registry-api.js";
import { cliErr, type CliError } from "../../core/errors/cli-error.js";
import { err, ok, type Result } from "../../core/errors/result.js";
import { out } from "../../core/terminal/out.js";

const search = searchOptions.handle(async ({ words, json, limit, verified, ...filters }, _cwd: string): Promise<Result<void, CliError>> => {
  // The registry normalizes the same way; sending normalized words lets equal searches share one CDN entry.
  const q = words.join(" ").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const narrowed = Object.values(filters).some((v) => v !== undefined) || verified;
  if (!q && !narrowed)
    return err(cliErr("Usage", { code: "search.nothing_to_search", what: "search needs words or a filter", remedy: "try `lintrules search react` or `lintrules search --library vitest`" }));
  const input = { ...(q ? { q } : {}), ...filters, ...(verified ? { verified } : {}), ...(limit === 20 ? {} : { limit }) };
  const found = await out.task("searching", () => callRegistry("searchRules", input, { cacheable: true }));
  if (!found.ok) return found;
  const { results, partial } = found.value;
  if (partial) out.warn("the search index did not answer, so these results come from the database and may miss typo matches");
  if (json) {
    out.data(JSON.stringify(results, null, 2));
    return ok(undefined);
  }
  if (results.length === 0) {
    out.info(q ? `No rules match "${q}".` : "No rules match those filters.");
    out.hint("try fewer or shorter words, or filter with --library, --tag or --linter");
    return ok(undefined);
  }
  const rows = results.map((r) => [`${r.owner}/${r.repo}/${r.name}`, String(r.installs), r.verified ? "verified" : "-", r.summary]);
  if (!out.isTty()) {
    for (const r of rows) out.data(r.join("\t"));
    return ok(undefined);
  }
  const header = ["RULE", "INSTALLS", "VERIFIED", "SUMMARY"];
  const widths = header.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i]!.length)));
  const line = (cells: readonly string[]) => cells.map((c, i) => (i === cells.length - 1 ? c : c.padEnd(widths[i]!))).join("  ");
  out.info(line(header));
  for (const r of rows) out.info(line(r));
  out.hint(`see one with \`lintrules info ${rows[0]![0]}\`, plant it with \`lintrules add ${rows[0]![0]}\``);
  return ok(undefined);
});

export { search };
