// @ts-check
import { test, expect } from '@playwright/test';

// The market update's layout from desktop to phone widths (this runs in the desktop project: it sets each viewport).
// The share table is wider than a phone: it scrolls inside its own labelled region, so the page itself never scrolls
// sideways, and the text of the table stays at a readable size.
const PAGES = ['/blog/china-cassava-chip-imports-2026', '/vi/tin-tuc/thi-truong-san-lat-trung-quoc-2026', '/zh-cn/cassava-chips/china-import-market-2026'];
const PRODUCT_PAGES = ['/products/dried-cassava-chips', '/vi/san-pham/san-lat-kho', '/zh-cn/cassava-chips'];

test('the market updates: no horizontal page overflow from 1440 to 320 px; the table scrolls in its region on phones', async ({ page }) => {
  for (const path of PAGES) {
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844], [320, 640]]) {
      const where = `${path} ${width}×${height}`;
      await page.setViewportSize({ width, height });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), where).toBe(0);
      const region = page.locator('figure section[aria-label]');
      const { scrolls, size } = await region.evaluate(el => ({ scrolls: el.scrollWidth > el.clientWidth, size: parseFloat(getComputedStyle(el.querySelector('tbody td')).fontSize) }));
      // Wide enough to show every column on a desktop, scrolling inside the region on a phone.
      expect(scrolls, where).toBe(width < 600);
      expect(size, where).toBeGreaterThanOrEqual(14);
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
