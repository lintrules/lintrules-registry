const PREFIX = "text|bg|border|ring|ring-offset|from|via|to|fill|stroke|outline|shadow|decoration|divide|accent|caret|placeholder";
const PALETTE = "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone";
const SHADE = "50|100|200|300|400|500|600|700|800|900|950";
const TAILWIND = new RegExp(`(^|[\\s:!\\-[(])((?:${PREFIX})-(?:(?:${PALETTE})-(?:${SHADE})|white|black))(?![\\w-])`, "g");
const RAW = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![\w-])|(?:rgba?|hsla?|oklch|oklab)\((?!\s*var\()/g;

function check(matches) {
  const out = [];
  for (const m of matches) {
    for (const hit of m.text.matchAll(TAILWIND)) {
      const start = hit.index + hit[1].length;
      out.push({ match: m, at: [start, start + hit[2].length] });
    }
    for (const hit of m.text.matchAll(RAW)) out.push({ match: m, at: [hit.index, hit.index + hit[0].length] });
  }
  return out;
}
