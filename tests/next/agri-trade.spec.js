// @ts-check
import { test, expect } from '../support/e2e.js';
import { PRODUCT_PATHS, localizePath } from '../../src/i18n/routes.js';

/**
 * The buyer's journey on HMV Global AgriTrade (/ecosystem/agri-trade, desktop and phone): the order of the sections, the one Quick
 * RFQ right below the hero, the ways to it (the hero, the closing call) and to the Trade Desk (the launcher, the closing
 * call), what the buyer typed surviving it all, the catalogue in one view, and the page's structure (one h1, no duplicate
 * ids). The phone's sticky button is in agri-trade.mobile.spec.js, the strip's desktop layout in agri-trade.desktop.spec.js,
 * the form itself in quick-rfq*.spec.js.
 */
const PAGE = '/ecosystem/agri-trade';
// The products' own pages, without the golden passion fruit's buyer-segment pages.
const PRODUCTS = PRODUCT_PATHS.filter(path => path.split('/').length === 3);
const LANGS = [
  { name: 'en', path: PAGE, h1: 'HMV Global AgriTrade Vietnamese agricultural products and raw materials for B2B buyers', quote: 'Request a quotation', desk: 'Ask HMV Trade Desk', product: 'Product' },
  { name: 'vi', path: `/vi${PAGE}`, h1: 'HMV Global AgriTrade Nông sản và nguyên liệu nông nghiệp Việt Nam cho người mua B2B', quote: 'Yêu cầu báo giá', desk: 'Trao đổi với HMV Trade Desk', product: 'Sản phẩm' },
];
const dataLayer = page => page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
const desk = page => page.getByRole('dialog', { name: 'HMV Trade Desk' });
const form = page => page.locator('#initiate-trade form');
const hero = page => page.locator('section[aria-labelledby="page-title"]');
const closing = page => page.locator('[data-final-cta]');
const launcher = page => page.getByRole('button', { name: 'HMV Trade Desk', exact: true });

test('the sections follow the buyer: hero, the Quick RFQ, the catalogue, the problems, who buys, the scope, the order, the reasons, the closing call', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const order = await page.evaluate(() => ['[aria-labelledby="page-title"]', '#initiate-trade', '#products', '#problems', '#customers', '#scope', '#process', '#why-hmv', '[data-final-cta]']
    .map(selector => /** @type {HTMLElement} */ (document.querySelector(selector)).getBoundingClientRect().top));
  expect(order).toEqual([...order].sort((a, b) => a - b));
  // In the DOM the Quick RFQ is the hero's next sibling and the catalogue's previous one; the hero holds no form.
  const siblings = await page.evaluate(() => ({
    next: document.querySelector('[aria-labelledby="page-title"]')?.nextElementSibling?.id,
    products: document.querySelector('#initiate-trade')?.nextElementSibling?.id,
    inHero: document.querySelectorAll('[aria-labelledby="page-title"] form').length,
  }));
  expect(siblings).toEqual({ next: 'initiate-trade', products: 'products', inHero: 0 });
});

for (const lang of LANGS) {
  test(`${lang.name}: one h1, one Quick RFQ, one form, unique ids, the anchor in place`, async ({ page }) => {
    await page.goto(lang.path, { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.locator('h1').evaluate(el => el.textContent)).toBe(lang.h1);
    await expect(page.locator('#initiate-trade')).toHaveCount(1);
    await expect(page.locator('main form')).toHaveCount(1);
    await expect(page.locator('h2#rfq-title')).toHaveCount(1);
    // Nothing is mounted twice, hidden or not: no id repeats.
    const duplicates = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    expect(duplicates).toEqual([]);
  });

  test(`${lang.name}: "${lang.quote}" reaches the Quick RFQ and opens no Trade Desk; the launcher opens it`, async ({ page }) => {
    await page.goto(lang.path, { waitUntil: 'networkidle' });
    await hero(page).getByRole('button', { name: lang.quote }).click();
    await expect(form(page).getByLabel(lang.product, { exact: true })).toBeFocused();
    await expect(desk(page)).toHaveCount(0);
    expect(await dataLayer(page)).toEqual([{ event: 'home_supply_plan_click', source: 'hero', locale: lang.name }]);

    // On a phone the launcher steps aside while the sticky way back to the form is on screen: here the form is in view.
    await launcher(page).click();
    await expect(desk(page)).toBeVisible();
    const events = await dataLayer(page);
    expect(events.map(e => e.event)).toEqual(['home_supply_plan_click', 'trade_desk_open']);
    expect(events[1]).toEqual({ event: 'trade_desk_open', source: 'launcher', locale: lang.name });
  });

  test(`${lang.name}: the catalogue in one view: the three groups and every product, each to its own page`, async ({ page }) => {
    await page.goto(lang.path);
    const hrefs = await page.locator('#products a').evaluateAll(links => links.map(a => a.getAttribute('href')));
    const expected = ['/products/fresh-fruit', '/products/spices-cashew-nuts', '/products/cassava-starch', ...PRODUCTS, '/ecosystem/agri-trade/products'].map(path => localizePath(path, lang.name));
    expect([...hrefs].sort()).toEqual([...expected].sort());
    await expect(hero(page).locator(`a[href="${localizePath('/ecosystem/agri-trade/products', lang.name)}"]:visible`)).toBeVisible();
  });
}

test('exactly one Quick RFQ: one instance, one set of ids, the same with what was typed after a resize', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const count = () => page.evaluate(() => ({
    anchors: document.querySelectorAll('#initiate-trade').length,
    forms: document.querySelectorAll('form').length,
    products: document.querySelectorAll('#initiate-trade select[id$="-product"]').length,
    h2: document.querySelectorAll('h2#rfq-title').length,
  }));
  expect(await count()).toEqual({ anchors: 1, forms: 1, products: 1, h2: 1 });
  await form(page).getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await page.evaluate(() => { document.querySelector('#initiate-trade form')?.setAttribute('data-mounted-once', 'yes'); });
  for (const [width, height] of [[390, 844], [768, 1024], [1280, 720], [1920, 1080]]) {
    await page.setViewportSize({ width, height });
    expect(await count(), `at ${width}`).toEqual({ anchors: 1, forms: 1, products: 1, h2: 1 });
    await expect(form(page)).toHaveAttribute('data-mounted-once', 'yes');
    await expect(form(page).getByLabel('Destination', { exact: true })).toHaveValue('Busan, South Korea');
  }
});

test('the form offers the Trade Desk only once the buyer has started; then it hands over what they typed', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const f = form(page);
  const row = page.locator('#initiate-trade').getByRole('button', { name: 'Open HMV Trade Desk' });
  await expect(row).toHaveCount(0);
  await expect(page.locator('#initiate-trade')).not.toContainText('Need guidance?');
  // Focusing it, pressing Continue empty: still not started.
  await f.getByLabel('Product', { exact: true }).focus();
  await f.getByRole('button', { name: 'Continue' }).click();
  await expect(row).toHaveCount(0);

  // The first answer: the row is there and carries it.
  await f.getByLabel('Product', { exact: true }).selectOption('dried-cassava-chips');
  await expect(row).toBeVisible();
  await f.getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await f.getByLabel('Estimated volume', { exact: true }).fill('500');
  await row.click();
  await expect(desk(page)).toBeVisible();
  await expect(desk(page).getByRole('log').locator('.desk-msg')).toHaveText([
    'HMVWhere would you like the goods delivered?',
    'YouBusan, South Korea',
    'HMVWhat volume are you planning to purchase?',
    'You500 MT / month',
    /^HMVThank you\. I have enough information to open a commercial inquiry/,
  ]);
  const events = await dataLayer(page);
  expect(events.at(-2)).toEqual({ event: 'trade_desk_open', source: 'agri_trade', product: 'dried-cassava-chips', locale: 'en' });
  expect(JSON.stringify(events)).not.toMatch(/Busan|500/);
});

test('the launcher opens the desk empty, whatever the form holds', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await form(page).getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await launcher(page).click();
  await expect(desk(page)).toBeVisible();
  await expect(desk(page).getByRole('log').locator('.desk-msg')).toHaveText(['HMVWhat product are you looking for?']);
});

test('what the buyer typed survives scrolling away, the closing call to action and the Trade Desk: one form, never remounted', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const f = form(page);
  await f.getByLabel('Product', { exact: true }).selectOption('dried-cassava-chips');
  await f.getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await f.getByLabel('Estimated volume', { exact: true }).fill('500');
  // Mark the very element: a remount would drop the mark.
  await page.evaluate(() => { document.querySelector('#initiate-trade form')?.setAttribute('data-mounted-once', 'yes'); });

  // To the end of the page, then back with the closing call to action.
  await closing(page).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(3000);
  await closing(page).getByRole('button', { name: 'Request a quotation' }).click();
  await expect(f.getByLabel('Product', { exact: true })).toBeFocused();
  await expect(f.getByLabel('Product', { exact: true })).toBeInViewport();
  await expect(f.getByLabel('Destination', { exact: true })).toHaveValue('Busan, South Korea');
  await expect(f.getByLabel('Estimated volume', { exact: true })).toHaveValue('500');
  await expect(f).toHaveAttribute('data-mounted-once', 'yes');
  expect((await dataLayer(page)).at(-1)).toEqual({ event: 'home_supply_plan_click', source: 'final', locale: 'en' });

  // The step survives too: on to the contact, away, and back to where the buyer was.
  await f.getByRole('button', { name: 'Continue' }).click();
  await f.getByLabel('Company', { exact: true }).fill('Example Foods B.V.');
  await closing(page).scrollIntoViewIfNeeded();
  await closing(page).getByRole('button', { name: 'Request a quotation' }).click();
  await expect(f.getByRole('heading', { name: 'Your contact details' })).toBeFocused();
  await expect(f.getByLabel('Company', { exact: true })).toHaveValue('Example Foods B.V.');
  await expect(f).toHaveAttribute('data-mounted-once', 'yes');

  // The Trade Desk opens and closes over the page; the form is as it was.
  await closing(page).getByRole('button', { name: 'Ask HMV Trade Desk' }).click();
  await expect(desk(page)).toBeVisible();
  expect((await dataLayer(page)).at(-1)).toEqual({ event: 'trade_desk_open', source: 'agri_trade_final', locale: 'en' });
  await page.keyboard.press('Escape');
  await expect(desk(page)).toBeHidden();
  await expect(f.getByLabel('Company', { exact: true })).toHaveValue('Example Foods B.V.');
  await expect(f).toHaveAttribute('data-mounted-once', 'yes');
  await expect(page.locator('main form')).toHaveCount(1);
});

test('keyboard: from the hero\'s button to the form with Enter; Tab goes on through the fields; no trap outside the desk', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const button = hero(page).getByRole('button', { name: 'Request a quotation' });
  await button.focus();
  await page.keyboard.press('Enter');
  const f = form(page);
  await expect(f.getByLabel('Product', { exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(f.getByLabel('Destination', { exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(f.getByLabel('Estimated volume', { exact: true })).toBeFocused();
  // Shift+Tab back to the page: focus is not held by the form, and it shows where it is.
  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
  expect(await page.evaluate(() => !!document.activeElement && !document.querySelector('#initiate-trade')?.contains(document.activeElement))).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(/** @type {Element} */ (document.activeElement)).outlineStyle)).not.toBe('none');
});

test('server-rendered: the sections, the form and the calls to action are in the HTML, in the buyer\'s order', async ({ request }) => {
  const html = await (await request.get(PAGE)).text();
  expect(html.match(/<h1[ >]/g)).toHaveLength(1);
  expect(html.match(/id="initiate-trade"/g)).toHaveLength(1);
  const at = ['id="page-title"', 'id="initiate-trade"', 'id="products"', 'id="problems"', 'id="customers"', 'id="scope"', 'id="process"', 'id="why-hmv"', 'data-final-cta'].map(text => html.indexOf(text));
  expect(at.every(i => i > -1)).toBe(true);
  expect([...at].sort((a, b) => a - b)).toEqual(at);
  // The sticky button is closed in the HTML: nothing for a crawler or a screen reader before the browser decides.
  expect(html).toMatch(/<div hidden="" data-sticky-supply-cta/);
});

test('reduced motion: the form is reached without smooth scrolling', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce', baseURL, viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe('auto');
  await closing(page).scrollIntoViewIfNeeded();
  await closing(page).getByRole('button', { name: 'Request a quotation' }).click();
  await expect(form(page).getByLabel('Product', { exact: true })).toBeInViewport();
  await context.close();
});
