const TOKEN = /\S+/g;

const utilityOf = (token) => {
  const parts = token.split(/:(?![^[]*\])/);
  return parts[parts.length - 1];
};

function check(matches) {
  const out = [];
  for (const m of matches) {
    for (const hit of m.text.matchAll(TOKEN)) {
      if (utilityOf(hit[0]).includes("[")) out.push({ match: m, at: [hit.index, hit.index + hit[0].length] });
    }
  }
  return out;
}
