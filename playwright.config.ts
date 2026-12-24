import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: "http://localhost:4100", locale: "fr-FR", trace: "retain-on-failure" },
  projects: [
    { name: "ordinateur", use: devices["Desktop Chrome"] },
    { name: "telephone", use: devices["Pixel 7"] },
  ],
  webServer: {
    command: "pnpm build && node apps/api/tests/e2e-server.ts",
    url: "http://localhost:4100/api/v1/health",
    timeout: 120_000,
  },
});
