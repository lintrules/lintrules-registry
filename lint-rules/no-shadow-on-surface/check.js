const FLOATING = /Popover|Dropdown|Menu|Dialog|Tooltip|Toast|Toaster|Sheet|Drawer|HoverCard|Select|Command|Combobox/;

const utilityOf = (token) => {
  const parts = token.split(/:(?![^[]*\])/);
  return parts[parts.length - 1].replace(/^!|!$/g, "").replace(/\/[\w.]+$/, "");
};

const isShadow = (u) => /^(?:drop-)?shadow(?:-.+)?$/.test(u) && !/-none$/.test(u);
const isBorder = (u) => /^border(?:-[xytblrse])?(?:-\d+)?$/.test(u);
const isRounded = (u) => u === "rounded" || u.startsWith("rounded-");

const classSpanOf = (text) => {
  const hit = /\sclassName\s*=\s*/.exec(text);
  if (!hit) return null;
  const from = hit.index + hit[0].length;
  if (text[from] !== "{") return [from, text.indexOf(text[from], from + 1) + 1];
  let depth = 0;
  for (let i = from; i < text.length; i++) {
    if (text[i] === "{") depth++;
    if (text[i] === "}" && --depth === 0) return [from, i + 1];
  }
  return [from, text.length];
};

const shadowsOnSurface = (text, from, to, name) => {
  const hits = [...text.slice(from, to).matchAll(/[^\s"'`(){},?]+/g)].map((h) => ({ at: from + h.index, token: h[0], u: utilityOf(h[0]) }));
  const us = hits.map((h) => h.u);
  if ((name && FLOATING.test(name)) || us.includes("bg-popover")) return [];
  const surface =
    (name !== null && /^Card/.test(name)) ||
    us.some((u) => u === "bg-card" || u.startsWith("bg-surface")) ||
    (us.some(isBorder) && us.some(isRounded));
  return surface ? hits.filter((h) => isShadow(h.u)) : [];
};

function check(matches) {
  const elements = matches.filter((m) => m.kind !== "string_fragment");
  const out = [];
  for (const m of matches) {
    if (m.kind === "string_fragment") {
      if (elements.some((e) => e.start <= m.start && m.end <= e.end)) continue;
      for (const h of shadowsOnSurface(m.text, 0, m.text.length, null)) out.push({ match: m, at: [h.at, h.at + h.token.length] });
      continue;
    }
    const name = /^<([A-Za-z_$][\w$.]*)/.exec(m.text);
    const span = classSpanOf(m.text);
    if (!name || !span) continue;
    for (const h of shadowsOnSurface(m.text, span[0], span[1], name[1])) out.push({ match: m, at: [h.at, h.at + h.token.length] });
  }
  return out;
}
