const QUERY_FILE = /(\.query|(^|\/)prefetch)\.tsx?$/;

function check(matches, h) {
  return QUERY_FILE.test(h.filePath()) ? matches : [];
}
