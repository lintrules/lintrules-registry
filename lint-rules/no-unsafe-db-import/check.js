const ALLOWED = ["src/server/api/trpc.ts", "src/server/db.ts"];
// Tests seed the rows they need straight through the client (no-mock-own-db asks them to).
const TEST_FILE = /\.(test|spec)\.[jt]sx?$/;

const resolve = (file, spec) =>
  file
    .split("/")
    .slice(0, -1)
    .concat(spec.split("/"))
    .reduce((acc, seg) => (seg === ".." ? acc.slice(0, -1) : seg === "." || seg === "" ? acc : acc.concat(seg)), [])
    .join("/");

const isDb = (spec, file) => {
  const bare = spec.replace(/\.(ts|tsx|js|jsx)$/, "");
  if (bare === "~/server/db") return true;
  if (!bare.startsWith(".")) return false;
  const target = resolve(file, bare);
  return target === "src/server/db" || target.endsWith("/src/server/db");
};

function check(matches, h) {
  const file = h.filePath();
  if (TEST_FILE.test(file) || ALLOWED.some((a) => file === a || file.endsWith("/" + a))) return [];
  return matches.filter((m) => isDb(m.vars.SRC.text.slice(1, -1), file));
}
