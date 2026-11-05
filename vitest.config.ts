import { defineConfig } from "vitest/config";

const e2e = process.env.RUN_E2E === "1";

export default defineConfig({
  test: e2e
    ? { include: ["e2e/**/*.e2e.test.ts"], globalSetup: ["e2e/_utils/registry-server.ts"], testTimeout: 120_000, hookTimeout: 120_000 }
    : { include: ["scripts/**/*.test.ts", "src/**/*.test.ts"] },
});
