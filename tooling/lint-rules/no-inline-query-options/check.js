const EXEMPT = /(\.query|\.test|(^|\/)prefetch)\.tsx$/;

function check(matches, h) {
  return EXEMPT.test(h.filePath()) ? [] : matches;
}
