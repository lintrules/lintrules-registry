const normalize = (path) =>
  path.split("/").reduce((out, part) => {
    if (part === "..") return out.slice(0, -1);
    if (part === "." || part === "") return out;
    return [...out, part];
  }, []);

const resolve = (fromDir, source) => {
  if (source.startsWith(".")) return normalize(`${fromDir.join("/")}/${source}`);
  const alias = /^[~@]\//.exec(source);
  const srcAt = fromDir.indexOf("src");
  if (!alias || srcAt === -1) return null;
  return normalize(`${fromDir.slice(0, srcAt + 1).join("/")}/${source.slice(2)}`);
};

// A _private folder belongs to its parent folder, so anything under that parent may import it.
const crossesSubtree = (fromDir, source) => {
  const target = resolve(fromDir, source);
  if (!target) return false;
  const at = target.findIndex((part) => part.startsWith("_"));
  if (at === -1) return false;
  const owner = target.slice(0, at);
  return !owner.every((part, i) => fromDir[i] === part);
};

function check(matches, h) {
  const fromDir = normalize(h.filePath()).slice(0, -1);
  return matches
    .filter((m) => crossesSubtree(fromDir, m.vars.SRC.text.slice(1, -1)))
    .map((m) => ({ match: m, at: [m.vars.SRC.start - m.start, m.vars.SRC.end - m.start] }));
}
