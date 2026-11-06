const words = { tokenizer: "word_v4", case_sensitive: false, stemming: false, remove_stopwords: false } as const;

// One row per rule, keyed by Rule.id. Names and lists keep every word as written; summaries are
// stemmed English. `slug` is the rule name as typed, for Fuzzy typo matching.
export const searchSchema = {
  ref: { type: "string", filterable: true },
  name: { type: "string", full_text_search: words },
  slug: { type: "string", fuzzy: true },
  summary: { type: "string", full_text_search: { ...words, language: "english", stemming: true, remove_stopwords: true } },
  tags: { type: "[]string", full_text_search: words, filterable: true },
  libraries: { type: "[]string", full_text_search: words, filterable: true },
  linters: { type: "[]string", full_text_search: words, filterable: true },
  owner: { type: "string", filterable: true },
  repo: { type: "string", filterable: true },
  verified: { type: "bool", filterable: true },
  fix_kind: { type: "string", filterable: true },
  installs: { type: "uint", filterable: true },
  synced_at: { type: "uint", filterable: true },
} as const;
