import { db } from "../src/server/db";
import { indexQuery } from "../src/server/search/index-query";
import { normalizeQuery } from "../src/server/search/normalize-query";
import { searchInputSchema } from "../src/server/search/search-input-schema";
import { searchRules } from "../src/server/search/search-rules";
import { searchSchema } from "../src/server/search/search-schema";
import { testNamespace } from "../src/server/search/test-namespace";

// usage: tsx scripts/perf-search.ts load|probe|drop <rules-test-name> [count] [--url <registry>]
// probe runs 100 fixed searches through searchRules in process, as the server would, and prints p50
// and p95 per kind, fallbacks, Turbopuffer's server time and, with --url, HTTP time end to end.
const [command = "", name = "", countArg = "0"] = process.argv.slice(2);
const opened = testNamespace(name);
if (!opened.ok || !name.startsWith("rules-test-")) {
  console.error("usage: perf-search.ts load|probe|drop rules-test-<name> [count], with TURBOPUFFER_API_KEY and TURBOPUFFER_REGION set");
  process.exit(2);
}
const { ns } = opened.value;

// A deterministic generator, so every load of the same size holds the same rules.
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  const t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  return (((t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ (t ^ (t >>> 14))) >>> 0) / 4294967296;
};
const rand = random(42);
const pick = <T>(list: readonly T[]) => list[Math.floor(rand() * list.length)]!;
const SYLLABLES = ["ka", "lo", "mi", "ru", "te", "va", "zo", "pe", "ni", "su", "bo", "da", "fi", "go", "hu", "je", "qua", "ri", "sto", "wex", "yal", "tor", "ben", "cly"];
const VOCAB = [...new Set(Array.from({ length: 6000 }, () => Array.from({ length: 2 + Math.floor(rand() * 2) }, () => pick(SYLLABLES)).join("")))]
  .filter((w) => !["dash", "stub", "promise"].some((t) => w.includes(t)))
  .slice(0, 3000);
const COMMON = ["react", "import", "style", "test", "async", "hook", "type", "export", "comment", "string"];
const LIBRARIES = ["react", "vue", "jest", "prisma", "next", "zod", "express", ...VOCAB.slice(0, 200)];
const TAGS = [...COMMON, ...VOCAB.slice(200, 500)];

const syntheticRow = (i: number, syncedAt: number) => {
  const words = Array.from({ length: 2 + Math.floor(rand() * 3) }, () => pick(VOCAB));
  const slug = [...new Set(words)].join("-");
  const owner = `syn-${VOCAB[i % 5000 % VOCAB.length]}`;
  const summary = Array.from({ length: 8 + Math.floor(rand() * 7) }, () => (rand() < 0.15 ? pick(COMMON) : rand() < 0.01 ? "dash" : pick(VOCAB))).join(" ");
  return {
    id: `perf-${i}`,
    ref: `${owner}/rules/${slug}`,
    name: slug.split("-").join(" "),
    slug,
    summary,
    tags: [pick(TAGS)],
    libraries: rand() < 0.02 ? ["vitest"] : rand() < 0.5 ? [pick(LIBRARIES)] : [],
    linters: rand() < 0.5 ? ["oxlint"] : ["eslint", "oxlint"],
    owner,
    repo: "rules",
    verified: false,
    fix_kind: pick(["fix", "suggestion", "none"]),
    installs: 0,
    synced_at: syncedAt,
  };
};

// The rules the probe expects first, written as sync-rule would write them.
const TARGETS = [
  { slug: "no-em-dash", summary: "No em dash characters in strings, comments, or JSX text.", tags: ["writing"], libraries: [] },
  { slug: "no-floating-promises-lite", summary: "Await or void every promise so a rejection is never dropped.", tags: ["async"], libraries: [] },
  { slug: "prefer-stub-env", summary: "Change env vars in tests only with vi.stubEnv.", tags: ["testing"], libraries: ["vitest"] },
].map((t) => ({
  id: `perf-target-${t.slug}`,
  ref: `lintrules/lintrules/${t.slug}`,
  name: t.slug.split("-").join(" "),
  linters: ["eslint", "oxlint"],
  owner: "lintrules",
  repo: "lintrules",
  verified: false,
  fix_kind: "none",
  installs: 0,
  synced_at: 0,
  ...t,
}));

const load = async (count: number) => {
  const started = Date.now();
  const BATCH = 5000;
  const batches = Math.ceil(count / BATCH);
  await ns.write({ upsert_rows: TARGETS, schema: searchSchema });
  const writeBatch = async (b: number) => {
    const rows = Array.from({ length: Math.min(BATCH, count - b * BATCH) }, (_, i) => syntheticRow(b * BATCH + i, started));
    await ns.write({ upsert_rows: rows, schema: searchSchema });
  };
  const queue = Array.from({ length: batches }, (_, b) => b);
  const worker = async (): Promise<void> => {
    const b = queue.shift();
    if (b === undefined) return;
    await writeBatch(b);
    if (b % 20 === 0) console.log(`batch ${b + 1}/${batches} written, ${((Date.now() - started) / 1000).toFixed(0)}s`);
    return worker();
  };
  await Promise.all(Array.from({ length: 8 }, worker));
  console.log(`loaded ${count} synthetic rules and ${TARGETS.length} targets into ${name} in ${((Date.now() - started) / 1000).toFixed(0)}s`);
  for (;;) {
    const meta = await ns.metadata();
    console.log(`index ${meta.index.status}, approx rows ${meta.approx_row_count}`);
    if (meta.index.status === "up-to-date") break;
    await new Promise((r) => setTimeout(r, 15_000));
  }
};

type Probe = { kind: "word" | "prefix" | "typo" | "target"; q: string; library?: string; expect?: string };

const probes = (): Probe[] => {
  const words = VOCAB.slice(1000, 1030);
  return [
    ...words.map((w) => ({ kind: "word" as const, q: w })),
    ...VOCAB.slice(1100, 1130).map((w) => ({ kind: "prefix" as const, q: `${pick(VOCAB)} ${w.slice(0, 4)}` })),
    ...VOCAB.filter((w) => w.length >= 7).slice(0, 36).map((w) => ({ kind: "typo" as const, q: `${w.slice(0, 3)}${w[3] === "x" ? "y" : "x"}${w.slice(4)}` })),
    { kind: "target", q: "em dash", expect: "no-em-dash" },
    { kind: "target", q: "no-em-da", expect: "no-em-dash" },
    { kind: "target", q: "no-promse", expect: "no-floating-promises-lite" },
    { kind: "target", q: "stub", library: "vitest", expect: "prefer-stub-env" },
  ];
};

const percentile = (values: readonly number[], p: number) => {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
};

const probe = async (url: string | undefined) => {
  const list = probes();
  const rows: { kind: string; ms: number; server: number; http: number | null; source: string; first: string; expect?: string }[] = [];
  // The first query after an idle namespace is the cold one; time it without the 400 ms budget.
  const c0 = performance.now();
  const first = await ns.multiQuery(indexQuery(normalizeQuery(list[0]!.q), searchInputSchema.parse({ q: list[0]!.q })) as Parameters<typeof ns.multiQuery>[0]);
  console.log(
    `first query: ${(performance.now() - c0).toFixed(1)} ms from here, turbopuffer server ${first.performance.server_total_ms} ms, cache ${first.performance.cache_temperature} (hit ratio ${first.performance.cache_hit_ratio})`,
  );
  for (const p of list) {
    const input = searchInputSchema.parse({ q: p.q, ...(p.library ? { library: p.library } : {}) });
    const t0 = performance.now();
    const found = await searchRules(db, ns, input);
    const ms = performance.now() - t0;
    const direct = await ns.multiQuery(indexQuery(normalizeQuery(p.q), input) as Parameters<typeof ns.multiQuery>[0]);
    const h0 = performance.now();
    const http = url
      ? await fetch(`${url}/api/cli/trpc/searchRules?input=${encodeURIComponent(JSON.stringify({ json: { q: normalizeQuery(p.q), ...(p.library ? { library: p.library } : {}) } }))}`).then(
          async (r) => (await r.text(), performance.now() - h0),
        )
      : null;
    rows.push({
      kind: p.kind,
      ms,
      server: direct.performance.server_total_ms,
      http,
      source: found.ok ? found.value.source : "error",
      first: found.ok ? (found.value.results[0]?.name ?? "") : "",
      ...(p.expect ? { expect: p.expect } : {}),
    });
  }
  for (const kind of ["word", "prefix", "typo", "target", "all"]) {
    const of = rows.filter((r) => kind === "all" || r.kind === kind);
    const http = of.flatMap((r) => (r.http === null ? [] : [r.http]));
    console.log(
      `${kind.padEnd(6)} n=${of.length} searchRules p50=${percentile(of.map((r) => r.ms), 50).toFixed(1)} p95=${percentile(of.map((r) => r.ms), 95).toFixed(1)} ms` +
        `  turbopuffer server p50=${percentile(of.map((r) => r.server), 50)} p95=${percentile(of.map((r) => r.server), 95)} ms` +
        (http.length ? `  http p50=${percentile(http, 50).toFixed(1)} p95=${percentile(http, 95).toFixed(1)} ms` : "") +
        `  fell back=${of.filter((r) => r.source !== "index").length}`,
    );
  }
  for (const r of rows.filter((x) => x.expect)) console.log(`target "${list[rows.indexOf(r)]!.q}": first=${r.first} expected=${r.expect} ${r.first === r.expect ? "PASS" : "FAIL"} (${r.ms.toFixed(1)} ms in process${r.http === null ? "" : `, ${r.http.toFixed(1)} ms over HTTP`})`);
};

if (command === "load") await load(Number(countArg));
else if (command === "probe") await probe(process.argv.includes("--url") ? process.argv[process.argv.indexOf("--url") + 1] : undefined);
else if (command === "drop") console.log(`${(await opened.value.drop()) ? "deleted" : "could not delete"} ${name}`);
else console.error(`unknown command ${command}`);
await db.$disconnect();
