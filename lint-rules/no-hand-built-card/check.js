const SPLIT = /[\s"'`(){},?]+/;

const utilityOf = (token) => {
  const parts = token.split(/:(?![^[]*\])/);
  return parts[parts.length - 1].replace(/^!|!$/g, "").replace(/\/.*$/, "");
};

const isBorder = (t) => /^border(?:-[xytblrse])?(?:-\d+)?$/.test(t);
const isRounded = (t) => t === "rounded" || t.startsWith("rounded-");
const isPadding = (t) => /^p[xytblrse]?-/.test(t);

function check(matches) {
  const attributes = matches.filter((m) => m.kind === "jsx_attribute");
  const covered = (m) => attributes.some((a) => a.start <= m.start && m.end <= a.end);
  return matches.filter((m) => {
    if (m.kind !== "jsx_attribute" && covered(m)) return false;
    const tokens = m.text.split(SPLIT).map(utilityOf);
    if (!tokens.some(isBorder) || !tokens.some(isRounded)) return false;
    return tokens.includes("bg-card") || (m.kind === "jsx_attribute" && tokens.some(isPadding));
  });
}
