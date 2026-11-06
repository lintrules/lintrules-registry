const MAX_LINES = 3;
const MAX_CHARS = 150;
const TEST_FILE = /\.(test|spec)\.[jt]sx?$/;

const innerBody = (body) => {
  const text = body.text.trim();
  return (text.startsWith("{") ? text.slice(1, -1) : text).trim();
};

// A `return` that isn't the last statement exits the helper, not its caller, so it can't be pasted in.
const hasEarlyReturn = (body) => {
  if (!body.text.trim().startsWith("{")) return false;
  const inner = innerBody(body);
  const returns = [...inner.matchAll(/\breturn\b/g)];
  if (returns.length === 0) return false;
  if (returns.length > 1) return true;
  return !/(^|[;}])\s*$/.test(inner.slice(0, returns[0].index));
};

function check(matches, h) {
  if (TEST_FILE.test(h.filePath())) return [];
  const decls = matches.filter((m) => m.vars.NAME && m.vars.BODY);
  const names = new Set(decls.map((m) => m.vars.NAME.start));
  const refs = matches.filter(
    (m) => (m.kind === "identifier" || m.kind === "shorthand_property_identifier") && !names.has(m.start),
  );
  const callees = new Set(matches.filter((m) => m.kind === "call_expression").map((m) => m.vars.CALLEE.start));
  return decls
    .filter((m) => {
      const used = refs.filter((r) => r.text === m.vars.NAME.text);
      if (used.length !== 1 || !callees.has(used[0].start)) return false;
      const body = innerBody(m.vars.BODY);
      return body.split("\n").length <= MAX_LINES && body.length <= MAX_CHARS && !hasEarlyReturn(m.vars.BODY);
    })
    .map((m) => ({ match: m, at: [m.vars.NAME.start - m.start, m.vars.NAME.end - m.start] }));
}
