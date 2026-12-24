// @ts-check
import { test, expect } from '../support/e2e.js';

// The market update's layout from desktop to the narrowest phone (this runs in the desktop project: it sets each viewport).
// The share table fits every width: nothing scrolls sideways inside it or on the page, so no scroll region has to be
// reached by keyboard in any browser, and every column stays readable.
const PAGES = ['/blog/china-cassava-chip-imports-2026', '/vi/tin-tuc/thi-truong-san-lat-trung-quoc-2026', '/zh-cn/cassava-chips/china-import-market-2026'];
const PRODUCT_PAGES = ['/products/dried-cassava-chips', '/vi/san-pham/san-lat-kho', '/zh-cn/cassava-chips'];

test('the market updates: no horizontal overflow from 1440 to 320 px; the whole table is visible at every width', async ({ page }) => {
  for (const path of PAGES) {
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [375, 667], [320, 640]]) {
      const where = `${path} ${width}×${height}`;
      await page.setViewportSize({ width, height });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), where).toBe(0);
      const fit = await page.locator('figure:has(table)').evaluate(figure => {
        const table = figure.querySelector('table');
        const frame = figure.getBoundingClientRect();
        const cells = [...table.querySelectorAll('th, td')].map(cell => cell.getBoundingClientRect());
        return {
          // The table is as wide as its frame, with no cell cut off by it.
          fits: table.scrollWidth <= figure.clientWidth && cells.every(r => r.left >= frame.left - 1 && r.right <= frame.right + 1),
          size: parseFloat(getComputedStyle(table.querySelector('tbody td')).fontSize),
          scrolls: figure.scrollWidth > figure.clientWidth,
        };
      });
      expect(fit.fits, where).toBe(true);
      expect(fit.scrolls, where).toBe(false);
      expect(fit.size, where).toBeGreaterThanOrEqual(13);
    }
  }
});

test('the market module on the cassava pages: no horizontal overflow at 320 px, the button inside its card', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of PRODUCT_PAGES) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    const inside = await page.locator('#market button').evaluate(button => {
      const card = button.closest('section').querySelector('.rounded-xl');
      const b = button.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return b.left >= c.left && b.right <= c.right;
    });
    expect(inside, path).toBe(true);
  }
});

test('the quality-information request: inside its card, no horizontal overflow at 320 px, on all four pages', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [...PRODUCT_PAGES, '/ko/tapioca-chips']) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), path).toBe(0);
    const inside = await page.locator('#quality aside button').evaluate(button => {
      const card = button.closest('aside');
      const b = button.getBoundingClientRect();
      const c = card.getBoundingClientRect();
      return b.left >= c.left && b.right <= c.right && b.height >= 44;
    });
    expect(inside, path).toBe(true);
  }
});
