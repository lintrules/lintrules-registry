const EXEMPT =
  /\.schema\.tsx?$|(^|\/)(page|layout|template|default|error|global-error|not-found|loading|route|middleware|instrumentation|sitemap|robots|manifest|opengraph-image|twitter-image|icon|apple-icon)\.tsx?$/;

function check(matches, h) {
  if (EXEMPT.test(h.filePath())) return [];
  return [...matches].sort((a, b) => a.start - b.start).slice(1);
}
