const PAGE = /(^|\/)page\.tsx$/;

function check(matches, h) {
  if (!PAGE.test(h.filePath())) return [];
  if (matches.some((m) => m.kind !== "call_expression")) return [];
  return matches.slice(0, 1);
}
