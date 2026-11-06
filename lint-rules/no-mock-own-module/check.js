const DB = ["~/server/db"];

const resolve = (file, spec) =>
  file
    .split("/")
    .slice(0, -1)
    .concat(spec.split("/"))
    .reduce((acc, seg) => (seg === ".." ? acc.slice(0, -1) : seg === "." || seg === "" ? acc : acc.concat(seg)), [])
    .join("/");

const specifierOf = (m) => {
  const first = m.vars.ARGS.find((a) => a.text !== ",");
  if (!first || !/^(["'`])[^$]*\1$/.test(first.text)) return null;
  return first.text.slice(1, -1).replace(/\.(ts|tsx|js|jsx)$/, "");
};

// The database has its own rule, no-mock-own-db, so it is skipped here to avoid a double report.
const isDb = (spec, file) => {
  if (DB.includes(spec)) return true;
  if (!spec.startsWith(".")) return false;
  const target = resolve(file, spec);
  return target === "src/server/db" || target.endsWith("/src/server/db");
};

function check(matches, h) {
  const file = h.filePath();
  return matches.filter((m) => {
    const spec = specifierOf(m);
    return spec !== null && (spec.startsWith("~/") || spec.startsWith(".")) && !isDb(spec, file);
  });
}
