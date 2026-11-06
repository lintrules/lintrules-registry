import { defineConfig } from "vitest/config";

// Indexing tests read repos from a local git fixture server instead of github.com.
export default defineConfig({
  test: { include: ["scripts/**/*.test.ts", "src/**/*.test.ts"], globalSetup: ["e2e/_utils/git-fixture-server.ts"], testTimeout: 60_000 },
});
