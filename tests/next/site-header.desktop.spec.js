// @ts-check
import { test, expect } from '@playwright/test';

// The site header from desktop to phone widths. Its full row (logo, six entries of the brand architecture, language menu,
// HMV Trade Desk) takes compact sizes from 1240 to 1399 px and is about 1100 px wide there (Vietnamese, Windows Chromium),
// so at 1239 px and below the links and actions are in the drawer, with room for a classic scrollbar. Before the brand
// architecture's menus the row was 1009 px and the drawer ended at 1079 px; between 821 and 1010 px it once overflowed every
// page by up to 167 px. The page-scoped
// header has no drawer and keeps its own row. The tests set each viewport themselves, so they run in the desktop
// project only (*.desktop.spec.js, playwright.next.config.js).
const PAGES = ['/', '/vi', '/products/dried-cassava-chips', '/vi/san-pham/san-lat-kho', '/products/passion-fruit', '/vi/san-pham/chanh-day'];
const DRAWER_MAX = 1239;
const WIDTHS = [821, 900, 1024, 1080, 1100, 1180, 1200, 1238, 1239, 1240, 1250, 1263, 1280, 1300, 1366, 1399, 1400, 1440, 375, 390, 768];

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const path of PAGES) {
  test(`${path}: no horizontal overflow from 375 to 1440 px; the drawer up to ${DRAWER_MAX} px, the full row above`, async ({ page }) => {
    test.setTimeout(120_000);
    const toggle = page.locator('.site-nav .mobile-toggle');
    const desk = page.locator('.site-nav .nav-support-btn');
    for (const width of WIDTHS) {
      const where = `${path} ${width}px`;
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      expect(await overflow(page), where).toBeLessThanOrEqual(0);
      const drawer = width <= DRAWER_MAX;
      await expect(toggle, where).toBeVisible({ visible: drawer });
      // A click before hydration does nothing: retry.
      if (drawer) await expect(async () => {
        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true', { timeout: 2_000 });
      }, where).toPass({ timeout: 15_000 });
      await expect(desk, where).toBeInViewport({ ratio: 1 });
      // The full row: every entry on one line, none under the language menu.
      if (!drawer) {
        const tops = await page.locator('.site-nav .nav-center > a, .site-nav .nav-center .nav-group').evaluateAll(els => els.map(el => Math.round(el.getBoundingClientRect().top)));
        expect(new Set(tops).size, where).toBe(1);
        const [center, right] = await Promise.all(['.nav-center', '.nav-right'].map(s => page.locator(`.site-nav ${s}`).boundingBox()));
        expect(right.x - (center.x + center.width), where).toBeGreaterThanOrEqual(0);
      }
    }
  });
}

test('the page-scoped header keeps its row, section links shown, where the site header has its drawer', async ({ page }) => {
  for (const path of ['/zh-cn/cassava-chips', '/ko/tapioca-chips', '/ko/tapioca-market']) {
    for (const width of [1025, 1030, 1040, 1041, 1042, 1043, 1044]) {
      const where = `${path} ${width}px`;
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      expect(await overflow(page), where).toBeLessThanOrEqual(0);
      // Every section link shown, then on one line, not the drawer's column: hidden links would all share top 0.
      const links = page.locator('.site-nav .nav-center > a');
      const count = await links.count();
      expect(count, where).toBeGreaterThan(1);
      for (let i = 0; i < count; i++) await expect(links.nth(i), where).toBeVisible();
      const tops = await links.evaluateAll(els => els.map(el => Math.round(el.getBoundingClientRect().top)));
      expect(new Set(tops).size, where).toBe(1);
      await expect(page.locator('.site-nav .nav-support-btn'), where).toBeInViewport({ ratio: 1 });
    }
  }
});
