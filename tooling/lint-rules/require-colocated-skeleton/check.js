const IN_SCOPE = /(^|\/)src\/app\/(.+\/)?_components\//;
const EXEMPT = /\.(skeleton|test)\.tsx$/;

const stemOf = (path) => {
  const parts = path.split("/");
  const name = parts[parts.length - 1];
  return name === "index.tsx" ? parts[parts.length - 2] : name.slice(0, -".tsx".length);
};

const importedNames = (text) => {
  const head = text.split(/\sfrom\s/)[0].replace(/^import\s+(type\s+)?/, "");
  const named = (head.match(/\{([^}]*)\}/) || [null, ""])[1]
    .split(",")
    .map((s) => s.trim().split(/\s+as\s+/).pop())
    .filter(Boolean);
  const fallback = head.replace(/\{[^}]*\}/, "").replace(/,/g, " ").trim().split(/\s+/)[0];
  return fallback ? named.concat(fallback) : named;
};

function check(matches, h) {
  const path = h.filePath();
  if (!IN_SCOPE.test(path) || EXEMPT.test(path)) return [];
  const stem = stemOf(path);
  const ownImport = (m, suffix) => m.kind === "import_statement" && new RegExp(`/${stem}\\.${suffix}["'];?$`).test(m.text);
  const jsx = matches.filter((m) => m.kind.startsWith("jsx_"));
  const trigger = matches.find((m) => m.kind === "call_expression") || matches.find((m) => ownImport(m, "query"));
  if (!trigger || jsx.length === 0) return [];
  if (!h.fileExists(`./${stem}.skeleton.tsx`)) return [trigger];
  const skeletons = matches.filter((m) => ownImport(m, "skeleton")).flatMap((m) => importedNames(m.text));
  const rendered = jsx.some((m) => skeletons.includes((m.text.match(/^<([\w.]+)/) || [])[1]));
  return rendered ? [] : [trigger];
}
