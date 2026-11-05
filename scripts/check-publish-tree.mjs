import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, sep } from "node:path";

// Checks the exact tarball that will be published: only allowlisted files, and no dependency that
// npm cannot install (workspace:, link:, file:) and no install scripts.
const [tarball] = process.argv.slice(2);
const dir = mkdtempSync(join(tmpdir(), "lintrules-pack-"));
execFileSync("tar", ["-xzf", tarball, "-C", dir]);
const root = join(dir, "package");
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const files = walk(root).map((f) => relative(root, f).split(sep).join("/"));

const ALLOWED = [/^package\.json$/, /^README\.md$/, /^LICENSE$/, /^dist\/(?:[a-z0-9_-]+\/)*[a-z0-9-]+(?:\.(?:options|gen))?\.js(?:\.map)?$/];
const REQUIRED = ["package.json", "dist/bin.js"];
const problems = [
  ...files.filter((f) => !ALLOWED.some((re) => re.test(f))).map((f) => `not allowlisted: ${f}`),
  ...REQUIRED.filter((f) => !files.includes(f)).map((f) => `missing: ${f}`),
];
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
for (const [name, version] of Object.entries(pkg.dependencies ?? {}))
  if (/^(workspace|link|file):/.test(version)) problems.push(`dependency ${name} is ${version}, which npm cannot install`);
for (const script of ["preinstall", "install", "postinstall"]) if (pkg.scripts?.[script]) problems.push(`install script: ${script}`);

if (problems.length > 0) {
  console.error(`The tarball is not publishable:\n  ${problems.join("\n  ")}`);
  process.exit(1);
}
console.log(`publish tree ok: ${files.length} files`);
