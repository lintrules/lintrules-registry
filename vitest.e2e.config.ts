import { defineConfig } from "vitest/config";

// A config file rather than RUN_E2E=1, which cmd.exe (pnpm's script shell on Windows) cannot parse.
export default defineConfig({
  test: { include: ["e2e/**/*.e2e.test.ts"], globalSetup: ["e2e/_utils/registry-server.ts"], testTimeout: 120_000, hookTimeout: 120_000 },
});
