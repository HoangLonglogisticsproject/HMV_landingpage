// @ts-check
import { test, expect } from '../support/e2e.js';

// The site header from desktop to phone widths. Its full row (logo, six entries, language menu, the partnership call to
// action) takes compact sizes from 1240 to 1399 px; at 1239 px and below the links and actions are in the drawer, with room
// for a classic scrollbar. Between 821 and 1010 px an earlier row once overflowed every page by up to 167 px. The page-scoped
// header (Chinese and Korean pages) has no drawer and keeps its own row. The tests set each viewport themselves, so they run
// in the desktop project only (*.desktop.spec.js, playwright.next.config.js).
const PAGES = ['/', '/vi', '/ecosystem/agri-trade', '/vi/san-pham/san-lat-kho', '/products/passion-fruit', '/vi/logistics'];
const DRAWER_MAX = 1239;
const WIDTHS = [821, 900, 1024, 1080, 1100, 1180, 1200, 1238, 1239, 1240, 1250, 1263, 1280, 1300, 1366, 1399, 1400, 1440, 375, 390, 768];

const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const path of PAGES) {
  test(`${path}: no horizontal overflow from 375 to 1440 px; the drawer up to ${DRAWER_MAX} px, the full row above`, async ({ page }) => {
    test.setTimeout(120_000);
    const toggle = page.locator('.site-nav .mobile-toggle');
    const cta = page.locator('.site-nav .nav-cta');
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
      await expect(cta, where).toBeInViewport({ ratio: 1 });
      // The full row: every entry on one line, none under the language menu.
      if (!drawer) {
        const tops = await page.locator('.site-nav .nav-center > a, .site-nav .nav-toggle').evaluateAll(els => els.map(el => { const b = el.getBoundingClientRect(); return Math.round(b.top + b.height / 2); }));
        expect(tops, where).toHaveLength(6);
        expect(Math.max(...tops) - Math.min(...tops), where).toBeLessThanOrEqual(1);
        const [logo, center, right] = await Promise.all(['.nav-left', '.nav-center', '.nav-right'].map(s => page.locator(`.site-nav ${s}`).boundingBox()));
        expect((center?.x ?? 0) - ((logo?.x ?? 0) + (logo?.width ?? 0)), where).toBeGreaterThanOrEqual(0);
        expect((right?.x ?? 0) - ((center?.x ?? 0) + (center?.width ?? 0)), where).toBeGreaterThanOrEqual(0);
      }
    }
  });
}

test('Our Services: exactly the four brands, whole in the window; it opens on hover, by click and by key, and closes on Escape and on leaving', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const button = page.locator('.site-nav').getByRole('button', { name: 'Our Services' });
  const menu = page.locator('#services-menu');
  await expect(menu).toBeHidden();
  await expect(button).toHaveAttribute('aria-expanded', 'false');

  // The mouse: open on the way in, its click keeps it open, closed some time after leaving.
  await button.hover();
  await expect(menu).toBeVisible();
  await button.click();
  await expect(menu).toBeVisible();
  await expect(menu.locator('li')).toHaveCount(4);
  expect(await menu.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual(['/ecosystem/agri-trade', '/logistics', '/trade-solutions', '/ecosystem/commerce-network']);
  for (const name of ['HMV AgriTrade', 'HMV Border Trade', 'HMV Sourcing', 'HMV Commerce Network']) await expect(menu.getByRole('link', { name: new RegExp(name) })).toBeInViewport({ ratio: 1 });
  await expect(menu.locator('[data-status="proposed"]')).toHaveCount(1);
  await page.mouse.move(640, 700);
  await expect(menu).toBeHidden();

  // The keyboard: Enter opens, Tab goes through the brands, Escape closes and gives the button its focus back.
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(menu.locator('a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  // Tabbing out of the last brand closes it behind the visitor.
  await page.keyboard.press('Enter');
  await menu.locator('a').last().focus();
  await page.keyboard.press('Tab');
  await expect(menu).toBeHidden();

  // A brand takes the visitor to its page, and the entry stays marked there.
  await button.hover();
  await menu.getByRole('link', { name: /HMV Border Trade/ }).click();
  await expect(page).toHaveURL(/\/logistics$/);
  await expect(menu).toBeHidden();
  await expect(button).toHaveClass(/nav-active/);
});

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
