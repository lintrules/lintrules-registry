const FONT = /@font-face|font-family|^fontFamily$|fonts\.(?:googleapis|gstatic)\.com|\.(?:woff2?|ttf|otf)(?:[?#)]|$)/m;

function check(matches, h) {
  if (/(^|\/)src\/styles\/fonts\.ts$/.test(h.filePath())) return [];
  return matches.map((m) => {
    const hit = m.kind === "string_fragment" ? FONT.exec(m.text) : null;
    return hit ? { match: m, at: [hit.index, hit.index + hit[0].length] } : m;
  });
}
