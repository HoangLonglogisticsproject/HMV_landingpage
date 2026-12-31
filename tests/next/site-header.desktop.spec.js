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
  await expect(menu.locator('> ul > li')).toHaveCount(4);
  const agri = menu.getByRole('button', { name: /AgriTrade/ });
  await expect(agri).toBeInViewport({ ratio: 1 });
  for (const name of ['Border Trade', 'Sourcing', 'Commerce Network']) await expect(menu.getByRole('link', { name: new RegExp(name) })).toBeInViewport({ ratio: 1 });
  expect(await menu.locator('a:visible').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual(['/logistics', '/trade-solutions', '/ecosystem/commerce-network']);
  // AgriTrade opens its own pages beside the brands, whole in the window, and the mouse reaches them without losing the menu.
  await agri.click();
  const pages = page.locator('#brand-menu');
  await expect(pages.getByRole('link')).toHaveText(['About AgriTrade', 'Product catalogue', 'Fresh fruit', 'Spices & cashew nuts', 'Cassava & starch', 'U.S. corn & soybeans']);
  for (const link of await pages.getByRole('link').all()) await expect(link).toBeInViewport({ ratio: 1 });
  await pages.getByRole('link', { name: 'Fresh fruit' }).hover();
  await page.waitForTimeout(400);
  await expect(pages).toBeVisible();
  await expect(menu.locator('[data-status="proposed"]')).toHaveCount(1);
  await page.mouse.move(640, 700);
  await expect(menu).toBeHidden();

  // The keyboard: Enter opens, Tab goes through the brands, Escape closes and gives the button its focus back.
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(agri).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(pages.getByRole('link').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(pages).toBeHidden();
  await expect(agri).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(button).toBeFocused();
  // Tabbing out of the last brand closes it behind the visitor.
  await page.keyboard.press('Enter');
  await menu.locator('a').last().focus();
  await page.keyboard.press('Tab');
  await expect(menu).toBeHidden();
  // Opened by a key, closed by the mouse: a click beside the links keeps it, one on the page closes it.
  await button.focus();
  await page.keyboard.press('Enter');
  await menu.click({ position: { x: 4, y: 4 } });
  await expect(menu).toBeVisible();
  await page.mouse.click(640, 700);
  await expect(menu).toBeHidden();

  // A brand takes the visitor to its page, and the entry stays marked there.
  await button.hover();
  await menu.getByRole('link', { name: /Border Trade/ }).click();
  await expect(page).toHaveURL(/\/logistics$/);
  await expect(menu).toBeHidden();
  await expect(button).toHaveClass(/nav-active/);
});

// A finger has no hover to leave: what it opened closes on a press outside. The unit tests add Safari's own clicks.
test.describe('Our Services by touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1366, height: 1024 } });
  test.beforeEach(({ page }) => page.clock.install());
  // Past the delay after which the menu follows a mouse that has left: what is still open then stays open.
  const settled = page => page.clock.runFor(1000);

  test('a wide tablet, the full row: a tap opens it, one inside keeps it; the button, the page, the header or Escape closes it', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const button = page.locator('.site-nav').getByRole('button', { name: 'Our Services' });
    const menu = page.locator('#services-menu');
    const open = async () => {
      await button.tap();
      await settled(page);
      await expect(menu).toBeVisible();
    };
    await open();
    // The edge of the list, above AgriTrade: the browser may give the tap to that button, which leads nowhere else.
    await menu.tap({ position: { x: 190, y: 2 } });
    await settled(page);
    await expect(menu).toBeVisible();
    await button.tap();
    await expect(menu).toBeHidden();

    // Plain text of the page, and the header itself between the logo and the entries: nothing to click on either.
    const heading = page.locator('main h2').first();
    await open();
    await heading.tap();
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await expect(button).not.toBeFocused();
    await open();
    await page.touchscreen.tap(1366 - 20, 46);
    await expect(menu).toBeHidden();

    await open();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();

    // The press that closes it still does what it was for.
    await open();
    await page.locator('main a[href="/ecosystem"]').first().tap();
    await expect(page).toHaveURL(/\/ecosystem$/);
    await expect(menu).toBeHidden();
    await open();
    await menu.getByRole('link', { name: /Sourcing/ }).tap();
    await expect(page).toHaveURL(/\/trade-solutions$/);
    await expect(menu).toBeHidden();
  });

  test('a tablet, the drawer: a tap on the page closes it with the brands, one inside does not; Escape closes the brands, then the drawer', async ({ page }) => {
    await page.setViewportSize({ width: 820, height: 1180 });
    await page.goto('/', { waitUntil: 'networkidle' });
    const nav = page.locator('.site-nav');
    const [toggle, drawer, menu] = [nav.locator('.mobile-toggle'), nav.locator('.nav-links-wrap'), page.locator('#services-menu')];
    const button = nav.getByRole('button', { name: 'Our Services' });
    // The button shows 36 px and takes 44: a finger just beside it.
    const box = await toggle.boundingBox();
    await page.touchscreen.tap((box?.x ?? 0) - 3, (box?.y ?? 0) - 3);
    await expect(drawer).toBeVisible();
    await button.tap();
    await expect(menu).toBeVisible();
    // The header above it, between the logo and the button, is part of it.
    await page.touchscreen.tap(410, 38);
    await settled(page);
    await expect(menu).toBeVisible();
    await page.touchscreen.tap(410, 1150);
    await expect(drawer).toBeHidden();
    await expect(menu).toBeHidden();

    await toggle.tap();
    await button.tap();
    await expect(menu).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(drawer).toBeVisible();
    await expect(button).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(toggle).toBeFocused();

    // The language menu is drawn outside the drawer but belongs to it: its option takes the tap.
    await toggle.tap();
    await nav.locator('.hmv-lang-trigger').tap();
    await page.getByRole('menuitem', { name: 'Tiếng Việt' }).tap();
    await expect(page).toHaveURL(/\/vi$/);
    await expect(drawer).toBeHidden();
  });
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
