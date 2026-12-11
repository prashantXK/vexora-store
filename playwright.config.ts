import { defineConfig, devices } from "@playwright/test";

/**
 * E2E critical flows (Phase 8). Tests run against the dev server
 * (npm run dev) and read the seeded demo database — they assert honest
 * sample-data outcomes (prices from the seed, login via documented demo
 * credentials) and never mutate stock-affecting state.
 */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3000",
    trace: "retain-on-failure",
    // Optional override for environments where the pinned Playwright
    // browser build isn't downloaded — point GV_CHROME_PATH at any
    // recent Chrome/Chromium binary.
    launchOptions: process.env.GV_CHROME_PATH
      ? { executablePath: process.env.GV_CHROME_PATH }
      : undefined,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: process.env.GV_BASE_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://localhost:3000",
        reuseExistingServer: true,
        timeout: 120_000,
      },
});
