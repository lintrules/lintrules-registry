const SCHEMA_FILE = /\.schema\.tsx?$/;

function check(matches, h) {
  return SCHEMA_FILE.test(h.filePath()) ? [] : matches;
}
