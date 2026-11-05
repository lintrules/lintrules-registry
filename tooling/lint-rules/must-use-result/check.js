function check(matches, h) {
  return matches.filter((m) => {
    const t = h.typeOf(m.vars.CALL, { awaited: true });
    return t !== null && t.parts.some((p) => p.properties.includes("_resultBrand"));
  });
}
