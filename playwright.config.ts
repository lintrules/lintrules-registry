import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.WEB_E2E_PORT ?? 3461);

export default defineConfig({
  testDir: "e2e/web",
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}` },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: { command: `pnpm start --port ${port}`, port, reuseExistingServer: false, timeout: 60_000 },
});
