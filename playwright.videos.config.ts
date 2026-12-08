import { defineConfig } from "@playwright/test";

// Tutorial video recorder (docs/videos/README.md) — NOT part of the test runs.
// `npm.cmd run videos -- 03` records e2e/videos/03-*.video.ts against the
// running dev server (demo data) and saves videos-out/03-services.webm.
export default defineConfig({
  testDir: "e2e/videos",
  testMatch: "*.video.ts",
  workers: 1,
  timeout: 5 * 60_000,
  expect: { timeout: 20_000 },
  reporter: "list",
  outputDir: "test-results/videos",
  use: {
    baseURL: "http://localhost:3000",
    locale: "ka-GE",
    timezoneId: "Asia/Tbilisi",
    viewport: { width: 1280, height: 720 },
    colorScheme: "light",
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/ka/login",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
