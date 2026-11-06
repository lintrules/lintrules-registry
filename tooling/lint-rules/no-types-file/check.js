const TYPES_FILE = /(^|\/)types\.tsx?$|\.types\.tsx?$/;

function check(matches, h) {
  if (!TYPES_FILE.test(h.filePath())) return [];
  return matches.map((m) => {
    const end = m.text.indexOf("\n");
    return { match: m, at: [0, end === -1 ? m.text.length : end] };
  });
}
