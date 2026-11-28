import { defineConfig } from '@playwright/test';

/**
 * Settings shared by every Playwright configuration of the Next.js site: playwright.config.js (the default, re-exporting
 * playwright.next.config.js), playwright.next.config.js (tests/next/), playwright.next-cms*.config.js (tests/next-cms/) and
 * playwright.next-visual.config.js (tests/next-visual/). Each adds its own base URL and web server.
 */
// Specs scoped by file name instead of skipped at run time: *.mobile.spec.js runs in the phone project only,
// *.desktop.spec.js in the desktop project only.
export const MOBILE_ONLY = /\.mobile\.spec\.js$/;
export const DESKTOP_ONLY = /\.desktop\.spec\.js$/;

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Limit workers to avoid resource contention on the large hero images
  workers: process.env.CI ? 1 : 4,
  timeout: 60_000,
  reporter: [['html', { open: 'never' }], ['list']],
  use: {
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    // Action timeout: covers clicks, assertions, waitForURL
    actionTimeout: 10_000,
    // Navigation timeout: covers page.goto, waitForLoadState
    navigationTimeout: 30_000,
  },
  projects: [
    {
      name: 'chromium-desktop',
      testIgnore: [MOBILE_ONLY],
      use: { browserName: 'chromium', viewport: { width: 1280, height: 720 } },
    },
    {
      name: 'chromium-mobile',
      testIgnore: [DESKTOP_ONLY],
      use: { browserName: 'chromium', viewport: { width: 375, height: 667 } },
    },
  ],
});
