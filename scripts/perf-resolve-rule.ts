import autocannon from "autocannon";

// usage: tsx scripts/perf-resolve-rule.ts <label>=<registry url>[=<resolveRule input as JSON>] ...
// Sends 50 sequential resolveRule calls (lintrules/no-em-dash unless an input is given) to each
// registry, interleaved over 5 rounds, and prints p50 and p95 of the response times per registry.
const ROUNDS = 5;
const REQUESTS = 50;
const targets = process.argv.slice(2).map((arg) => {
  const [label = "", url = "", ...input] = arg.split("=");
  return { label, url, input: input.length ? input.join("=") : JSON.stringify({ owner: "lintrules", name: "no-em-dash" }), times: [] as number[] };
});

const measure = (url: string, input: string, amount: number) =>
  new Promise<number[]>((resolveRun, reject) => {
    const times: number[] = [];
    const instance = autocannon(
      {
        url: `${url}/api/cli/trpc/resolveRule`,
        method: "POST",
        headers: { "content-type": "application/json" },
        body: `{"json":${input}}`,
        connections: 1,
        amount,
      },
      (error, result) => (error ? reject(error) : result.non2xx > 0 ? reject(new Error(`${result.non2xx} non-2xx answers from ${url}`)) : resolveRun(times)),
    );
    instance.on("response", (_client, _status, _bytes, responseTime) => times.push(responseTime));
  });

const percentile = (sorted: readonly number[], p: number) => sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;

for (const t of targets) await measure(t.url, t.input, 10);
for (const round of Array.from({ length: ROUNDS }, (_, i) => i + 1)) {
  for (const t of targets) t.times.push(...(await measure(t.url, t.input, REQUESTS)));
  console.log(`round ${round} done`);
}
for (const t of targets) {
  const sorted = [...t.times].sort((a, b) => a - b);
  console.log(`${t.label}: n=${sorted.length} p50=${percentile(sorted, 50).toFixed(2)} ms p95=${percentile(sorted, 95).toFixed(2)} ms`);
}
