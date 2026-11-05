import { afterAll } from "vitest";

const before = new Set(Object.keys(process.env).filter((k) => process.env[k] === "undefined"));

// `process.env.X = undefined` stores the string "undefined", which every later test then reads.
afterAll(() => {
  const leaked = Object.keys(process.env).filter((k) => process.env[k] === "undefined" && !before.has(k));
  if (leaked.length > 0)
    throw new Error(`a test set process.env.${leaked[0]} = undefined, which stores the string "undefined"; use vi.stubEnv`);
});
