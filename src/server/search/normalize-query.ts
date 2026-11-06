// Lowercase words separated by single spaces: "No-Em-Da" and "no em da" are the same search, and
// the same cache key. Punctuation separates words, as Turbopuffer's tokenizer does.
export const normalizeQuery = (q: string) => q.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
