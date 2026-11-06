const PAGE_OR_LAYOUT = /(^|\/)src\/app\/(.+\/)?(page|layout)\.tsx$/;

function check(matches, h) {
  return PAGE_OR_LAYOUT.test(h.filePath()) ? matches : [];
}
