const STRINGS = ["LINTRULES_REGISTRY_URL", "NO_COLOR", "FORCE_COLOR", "TERM", "CI"] as const;
const FLAGS = ["LINTRULES_DEBUG"] as const;

type Env = Readonly<Partial<Record<(typeof STRINGS)[number], string>>> & Readonly<Record<(typeof FLAGS)[number], boolean>>;

// Read fresh on every call so tests can vi.stubEnv; an empty string reads as unset.
const env = (): Env =>
  Object.fromEntries([
    ...STRINGS.map((k) => [k, process.env[k] || undefined]),
    ...FLAGS.map((k) => [k, process.env[k] === "1" || process.env[k] === "true"]),
  ]) as Env;

export { env };
