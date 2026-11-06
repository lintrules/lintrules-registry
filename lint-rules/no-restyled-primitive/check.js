// Skeleton mirrors the shape of what is loading (round avatar, card radius), so only its color is locked.
const SHAPE_OK = ["Skeleton"];

const TEXT_NOT_COLOR = /^text-(?:xs|sm|base|lg|xl|\dxl|left|center|right|justify|start|end|wrap|nowrap|balance|pretty|ellipsis|clip)$/;
const BG_NOT_COLOR = /^bg-(?:fixed|local|scroll|clip-.+|origin-.+|repeat.*|no-repeat|auto|cover|contain|center|top|bottom|left.*|right.*|none|gradient-.+|linear-.+|radial.*|conic.*|blend-.+|position-.+|size-.+)$/;
const BORDER_SHAPE = /^(?:border|divide)(?:-[xytblrse])?(?:-\d+|-reverse)?$|^(?:border|divide|outline)-(?:solid|dashed|dotted|double|hidden|none)$/;
const NOT_COLOR = /^(?:ring(?:-offset)?(?:-\d+)?|ring-inset|outline(?:-\d+|-offset-.+)?|shadow(?:-(?:2xs|xs|sm|md|lg|xl|2xl|inner|none))?|decoration-(?:\d+|auto|from-font|clone|slice|solid|double|dotted|dashed|wavy)|(?:from|via|to)-\d+%|stroke-\d+|border-(?:collapse|separate|spacing.*))$/;
const COLOR_PREFIX = /^(?:text|bg|border(?:-[xytblrse])?|ring(?:-offset)?|outline|shadow|fill|stroke|from|via|to|divide|decoration|accent|caret|placeholder)-/;

const utilityOf = (token) => {
  const parts = token.split(/:(?![^[]*\])/);
  return parts[parts.length - 1].replace(/^!|!$/g, "").replace(/^-/, "").replace(/\/[\w.]+$/, "");
};

const isShape = (u) => u === "rounded" || u.startsWith("rounded-") || BORDER_SHAPE.test(u);
const isColor = (u) =>
  COLOR_PREFIX.test(u) && !u.includes("[") && !TEXT_NOT_COLOR.test(u) && !BG_NOT_COLOR.test(u) && !BORDER_SHAPE.test(u) && !NOT_COLOR.test(u);

const importedNames = (text) => {
  const names = [];
  const named = /\{([^}]*)\}/.exec(text);
  if (named) {
    for (const part of named[1].split(",")) {
      const local = part.trim().split(/\s+as\s+/).pop();
      if (local && local !== "type") names.push(local.replace(/^type\s+/, ""));
    }
  }
  const def = /^import\s+(?:type\s+)?([A-Za-z_$][\w$]*)/.exec(text);
  if (def && def[1] !== "type") names.push(def[1]);
  return names;
};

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

function check(matches) {
  const primitives = matches.filter((m) => m.kind === "import_statement").flatMap((m) => importedNames(m.text));
  const out = [];
  for (const m of matches) {
    if (m.kind === "import_statement") continue;
    const name = /^<([A-Za-z_$][\w$]*)/.exec(m.text);
    if (!name || !primitives.includes(name[1])) continue;
    const span = classSpanOf(m.text);
    if (span === null) continue;
    const from = span[0];
    const shapeOk = SHAPE_OK.includes(name[1]);
    for (const hit of m.text.slice(from, span[1]).matchAll(/[^\s"'`(){},?]+/g)) {
      const u = utilityOf(hit[0]);
      if (isColor(u) || (!shapeOk && isShape(u))) {
        const start = from + hit.index;
        out.push({ match: m, at: [start, start + hit[0].length] });
      }
    }
  }
  return out;
}
