function check(matches, h) {
  const file = h.filePath();
  if (file === "src/server/db.ts" || file.endsWith("/src/server/db.ts")) return [];
  return matches;
}
