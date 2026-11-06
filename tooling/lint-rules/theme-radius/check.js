const SIDES = "(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee)";
const SIZES = ["none", "full", "sm", "md", "lg", "xl", "2xl", "3xl", "4xl"];
const ROUNDED = new RegExp(`^rounded(?:-${SIDES})?(?:-(.+))?$`);
const TOKEN = /[^\s"'`]+/g;

const utilityOf = (token) => {
  const parts = token.split(/:(?![^[]*\])/);
  return parts[parts.length - 1].replace(/^!|!$/g, "");
};

// Bare "rounded" is also an English word, so only flag it in a string that reads as a class list.
const looksLikeClasses = (tokens) =>
  tokens.every((t) => /^[!a-z0-9:\-[\]\/.%&>_()#=,@*]+$/.test(t)) && (tokens.length === 1 || tokens.some((t) => /[-:]/.test(t)));

const offTheme = (token, classList) => {
  const hit = ROUNDED.exec(utilityOf(token));
  if (!hit) return false;
  if (hit[1] === undefined) return classList;
  return !SIZES.includes(hit[1]);
};

function check(matches) {
  const out = [];
  for (const m of matches) {
    if (m.kind === "pair") {
      if (!/var\(--radius/.test(m.text)) out.push(m);
      continue;
    }
    const hits = [...m.text.matchAll(TOKEN)];
    const classList = looksLikeClasses(hits.map((h) => h[0]));
    for (const hit of hits) {
      if (offTheme(hit[0], classList)) out.push({ match: m, at: [hit.index, hit.index + hit[0].length] });
    }
  }
  return out;
}
