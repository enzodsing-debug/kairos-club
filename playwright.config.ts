import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: 1,
  use: {
    ...devices["Desktop Chrome"], baseURL: "http://127.0.0.1:3000",
    launchOptions: process.env.KAIROS_TEST_CHROME ? { executablePath: process.env.KAIROS_TEST_CHROME } : undefined
  },
  webServer: process.env.KAIROS_EXTERNAL_SERVER ? undefined : {
    command: "npm run dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 90_000
  }
});
