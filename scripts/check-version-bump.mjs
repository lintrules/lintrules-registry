// usage: check-version-bump.mjs <pr version> <base version>. Fails unless the PR's version is strictly higher.
const [pr, base] = process.argv.slice(2);
const parse = (v) => (/^\d+\.\d+\.\d+$/.test(v ?? "") ? v.split(".").map(Number) : null);
const [a, b] = [parse(pr), parse(base)];
if (!a || !b) {
  console.error(`::error::unparseable versions: pr=${pr} base=${base}`);
  process.exit(1);
}
const cmp = a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
if (cmp <= 0) {
  console.error(`::error::packages/cli changed but its version ${cmp === 0 ? "is unchanged" : "went down"} (${base} -> ${pr}). Bump packages/cli/package.json.`);
  process.exit(1);
}
console.log(`version bumped ${base} -> ${pr}`);
