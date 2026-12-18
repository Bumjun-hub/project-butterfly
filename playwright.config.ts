import { defineConfig, devices } from "@playwright/test";

// Keep the CSS viewport and WebGL path, reducing only raster pixels on hosted runners.
const chromium = {
  ...devices["Desktop Chrome"],
  ...(process.env.CI ? { deviceScaleFactor: 0.5 } : {}),
};

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  // Chromium software rendering competes for CPU when two villages animate together.
  workers: 1,
  timeout: process.env.CI ? 90_000 : 30_000,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3100",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium-desktop", use: { ...chromium } },
    {
      name: "chromium-narrow",
      use: { ...chromium, viewport: { width: 390, height: 844 } },
    },
  ],
  webServer: {
    command: "npm run start -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
