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

// Exactly 1240 px is the narrowest full row, where the two lists have the least room.
for (const [lang, width] of [['en', 1240], ['vi', 1240], ['en', 1440], ['vi', 1440]]) {
  test(`${lang} ${width}px: Our Services has exactly the four brands, whole in the window; it opens on hover, by click and by key, and closes on Escape and on leaving`, async ({ page }) => {
    const root = lang === 'vi' ? '/vi' : '';
    await page.setViewportSize({ width, height: 900 });
    await page.goto(root || '/', { waitUntil: 'networkidle' });
    const button = page.locator('.site-nav .nav-toggle');
    const menu = page.getByRole('menu', { name: lang === 'vi' ? 'Dịch vụ' : 'Our Services' });
    const pages = page.getByRole('menu', { name: 'AgriTrade' });
    const agri = menu.getByRole('menuitem', { name: 'AgriTrade' });
    const logistics = menu.getByRole('menuitem', { name: 'Logistics' });
    const parcels = page.getByRole('menu', { name: 'Logistics' });
    const cta = page.locator('.site-nav .nav-cta');
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');

    // The mouse: open on the way in, closed some time after leaving.
    await button.hover();
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('menuitem')).toHaveCount(4);
    for (const item of await menu.getByRole('menuitem').all()) await expect(item).toBeInViewport({ ratio: 1 });
    // AgriTrade has pages of its own, and Logistics where the page of personal parcels may be shown, as in this build; the unit tests have it where it may not.
    expect(await menu.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual(['/trade-solutions', '/ecosystem/commerce-network'].map(path => root + path));
    await expect(menu.locator('[data-status="proposed"]')).toHaveCount(1);
    // AgriTrade opens its own pages beside the brands and leads nowhere itself; the mouse reaches them without losing either list.
    await agri.hover();
    await expect(pages.getByRole('menuitem')).toHaveText(lang === 'vi'
      ? ['Giới thiệu AgriTrade', 'Danh mục sản phẩm', 'Trái cây tươi', 'Gia vị & hạt điều', 'Sắn & tinh bột sắn', 'Ngô & đậu nành Mỹ']
      : ['About AgriTrade', 'Product catalogue', 'Fresh fruit', 'Spices & cashew nuts', 'Cassava & starch', 'U.S. corn & soybeans']);
    for (const link of await pages.getByRole('menuitem').all()) await expect(link).toBeInViewport({ ratio: 1 });
    await agri.click();
    await expect(page).toHaveURL(new RegExp(`:\\d+${root || '/'}$`));
    const [first, second, action] = await Promise.all([menu, pages, cta].map(el => el.boundingBox()));
    expect(second?.x).toBeGreaterThanOrEqual((first?.x ?? 0) + (first?.width ?? 0));
    expect(Math.min(first?.y ?? 0, second?.y ?? 0), 'below the call to action').toBeGreaterThanOrEqual((action?.y ?? 0) + (action?.height ?? 0));
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    // One brand's list at a time. The menu waits a moment for a mouse on its way to the open list; one that stays on another brand opens that one's.
    await logistics.hover();
    await page.waitForTimeout(400);
    await logistics.hover({ position: { x: 30, y: 15 } });
    await expect(parcels.getByRole('menuitem')).toHaveText(lang === 'vi' ? ['Giới thiệu Logistics', 'Gửi hàng quốc tế'] : ['About Logistics', 'International parcels']);
    for (const link of await parcels.getByRole('menuitem').all()) await expect(link).toBeInViewport({ ratio: 1 });
    await expect(pages).toBeHidden();
    await agri.hover();
    await pages.getByRole('menuitem').last().hover();
    await page.waitForTimeout(400);
    await expect(pages).toBeVisible();
    await page.mouse.move(100, 800);
    await expect(menu).toBeHidden();
    await expect(pages).toBeHidden();

    // A click after the hover keeps it open; another closes it, and one more opens it, with AgriTrade closed.
    await button.hover();
    await expect(menu).toBeVisible();
    await button.click();
    await page.mouse.move(100, 800);
    await page.waitForTimeout(400);
    await expect(menu).toBeVisible();
    await button.click();
    await expect(menu).toBeHidden();
    await button.click();
    await expect(menu).toBeVisible();
    await expect(pages).toBeHidden();
    await page.mouse.click(100, 800);
    await expect(menu).toBeHidden();

    // The keyboard: Enter opens, the arrows go through both lists, Escape closes the innermost and gives the focus back.
    await button.focus();
    await page.keyboard.press('Enter');
    await expect(agri).toBeFocused();
    await page.keyboard.press('ArrowRight');
    await expect(pages.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await expect(pages).toBeHidden();
    await expect(agri).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(pages.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(pages).toBeHidden();
    await expect(agri).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(button).toBeFocused();

    // A brand takes the visitor to its page, the first of its list, and the entry stays marked there.
    await page.keyboard.press('Enter');
    await expect(agri).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(logistics).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(parcels.getByRole('menuitem').first()).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${root}/logistics$`));
    await expect(menu).toBeHidden();
    await expect(button).toHaveClass(/nav-active/);
  });
}

for (const [lang, width] of [['en', 375], ['vi', 375], ['en', 1239], ['vi', 1239]]) {
  test(`${lang} ${width}px: in the drawer the brands, and AgriTrade's pages, open below their entries, within the window; the call to action stays within reach`, async ({ page }) => {
    const root = lang === 'vi' ? '/vi' : '';
    await page.setViewportSize({ width, height: 812 });
    await page.goto(root || '/', { waitUntil: 'networkidle' });
    const nav = page.locator('.site-nav');
    await nav.locator('.mobile-toggle').click();
    const [button, agri] = [nav.locator('.nav-toggle'), nav.locator('.nav-brand-toggle[aria-controls=agri-trade-menu]')];
    const [menu, pages] = [nav.locator('#services-menu'), nav.locator('#agri-trade-menu')];
    for (let time = 0; time < 2; time++) {
      await button.click();
      await expect(menu.locator('> ul > li')).toHaveCount(4);
      await expect(pages).toBeHidden();
      await agri.click();
      await expect(pages.locator('a')).toHaveCount(6);
      for (const link of await menu.locator('a:visible, button:visible').all()) {
        const box = await link.boundingBox();
        expect(box?.height, 'a finger').toBeGreaterThanOrEqual(44);
        expect((box?.x ?? -1) >= 0 && (box?.x ?? 0) + (box?.width ?? 0) <= width).toBe(true);
      }
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await nav.locator('.nav-cta').scrollIntoViewIfNeeded();
      await expect(nav.locator('.nav-cta')).toBeInViewport({ ratio: 1 });
      await button.click();
      await expect(menu).toBeHidden();
    }
    await button.click();
    await agri.click();
    await pages.locator('a').nth(1).click();
    await expect(page).toHaveURL(new RegExp(`${root}/ecosystem/agri-trade/products$`));
    await expect(nav.locator('.nav-links-wrap')).toHaveClass(/^((?!nav-open).)*$/);
  });
}

// A finger has no hover to leave: what it opened closes on a press outside. The unit tests add Safari's own clicks.
test.describe('Our Services by touch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1366, height: 1024 } });
  test.beforeEach(({ page }) => page.clock.install());
  // Past the delay after which the menu follows a mouse that has left: what is still open then stays open.
  const settled = page => page.clock.runFor(1000);

  test('a wide tablet, the full row: a tap opens it, one inside keeps it; the button, the page, the header or Escape closes it', async ({ page }) => {
    await page.goto('/', { waitUntil: 'networkidle' });
    const button = page.locator('.site-nav').getByRole('button', { name: 'Our Services' });
    const menu = page.getByRole('menu', { name: 'Our Services' });
    const open = async () => {
      await button.tap();
      await settled(page);
      await expect(menu).toBeVisible();
    };
    await open();
    // AgriTrade by a tap: its pages open beside the brands.
    await menu.getByRole('menuitem', { name: 'AgriTrade' }).tap();
    await settled(page);
    await expect(page.getByRole('menu', { name: 'AgriTrade' }).getByRole('menuitem').last()).toBeInViewport({ ratio: 1 });
    await expect(menu).toBeVisible();
    await button.tap();
    await expect(menu).toBeHidden();

    // Plain text of the page, and the header itself between the logo and the entries: nothing to click on either.
    const heading = page.locator('main h2').first();
    await open();
    await heading.tap();
    await expect(menu).toBeHidden();
    await expect(button).toHaveAttribute('aria-expanded', 'false');
    await settled(page);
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
    await menu.getByRole('menuitem', { name: 'Sourcing' }).tap();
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
