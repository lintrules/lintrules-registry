const ALLOWED = /(^|\/)src\/components\/ui\//;
const BANNED = /(^|\/)src\/(lib|utils)\/|(^|\/)(common|shared)\/|(^|\/)(utils|helpers)\.tsx?$/;

function check(matches, h) {
  const file = h.filePath();
  if (ALLOWED.test(file) || !BANNED.test(file)) return [];
  return matches.map((m) => {
    const end = m.text.indexOf("\n");
    return { match: m, at: [0, end === -1 ? m.text.length : end] };
  });
}
