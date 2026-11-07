import { defineConfig, devices } from "@playwright/test";
import { WEB_PORT } from "./e2e/web/stack/web-port";

// The global setup boots `next start` on WEB_PORT with a database of its own and plants the garden
// the pages render (e2e/web/stack/garden.ts).
export default defineConfig({
  testDir: "e2e/web",
  fullyParallel: true,
  reporter: [["list"]],
  globalSetup: "./e2e/web/stack/web-stack.ts",
  timeout: 60_000,
  use: { baseURL: `http://localhost:${WEB_PORT}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
