// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * HMV Global AgriTrade on a desktop (1280×720, collected only by the chromium-desktop project): the hero is whole on the first
 * screen with the Quick RFQ attached to its lower edge; the Quick RFQ is one compact horizontal strip, of the same height
 * and place through its steps; there is no phone button; nothing overflows at the widths of the layout.
 */
const PAGE = '/ecosystem/agri-trade';
const HERO = 'section[aria-labelledby="page-title"]';
const form = page => page.locator('#initiate-trade form');
const box = (page, selector) => page.locator(selector).first().evaluate(el => { const b = el.getBoundingClientRect(); return { x: b.x, y: b.y + scrollY, width: b.width, height: b.height, right: b.right, bottom: b.bottom + scrollY }; });
const noOverflow = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

test('first screen: the name, the statement and both ways on; the strip begins at the hero\'s lower edge and covers none of them', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const hero = page.locator(HERO);
  await expect(hero.locator('h1')).toBeInViewport({ ratio: 1 });
  await expect(hero.getByRole('button', { name: 'Request a quotation' })).toBeInViewport({ ratio: 1 });
  await expect(hero.getByRole('link', { name: 'Browse the catalogue' })).toBeInViewport({ ratio: 1 });
  const [area, strip, button] = await Promise.all([box(page, HERO), box(page, '#initiate-trade form'), box(page, `${HERO} button`)]);
  expect(strip.y).toBeGreaterThanOrEqual(area.bottom - 40);
  expect(strip.y).toBeLessThanOrEqual(area.bottom);
  expect(strip.y).toBeGreaterThanOrEqual(button.bottom + 12);
  await expect(page.locator(`${HERO} form`)).toHaveCount(0);
  // The photograph is the page's largest element: one eager image, asked for first.
  await expect(hero.locator('img[loading="eager"][fetchpriority="high"]')).toHaveCount(1);
  await expect(page.locator('main img[loading="eager"]')).toHaveCount(1);
});

test('1280 px: the strip is one compact horizontal row: the intro, then product, destination, volume and its unit, Continue', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const f = form(page);
  const strip = await box(page, '#initiate-trade form');
  expect(strip.height).toBeLessThanOrEqual(170);
  expect(strip.width).toBeGreaterThanOrEqual(1100);
  const { intro, product, destination, amount, unit, button } = await page.evaluate(() => {
    const centre = el => { const b = el.getBoundingClientRect(); return { x: b.left, right: b.right, y: b.top + b.height / 2 }; };
    const root = document.querySelector('#initiate-trade form');
    const labelled = text => root.querySelector(`[id="${[...root.querySelectorAll('label')].find(l => l.textContent.trim() === text)?.htmlFor}"]`);
    return {
      intro: centre(root.querySelector('h2')),
      product: centre(labelled('Product')), destination: centre(labelled('Destination')), amount: centre(labelled('Estimated volume')),
      unit: centre(root.querySelector('select[aria-label="Unit"]')), button: centre(root.querySelector('button[type="submit"]')),
    };
  });
  // One row: the controls' middles within a few pixels of each other, in reading order from the left.
  for (const c of [destination, amount, unit, button]) expect(Math.abs(c.y - product.y)).toBeLessThanOrEqual(12);
  const lefts = [intro, product, destination, amount, unit, button].map(c => c.x);
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  // Nothing is clipped: the longest product name fits its select, the placeholder its field.
  await f.getByLabel('Product', { exact: true }).selectOption('dried-cassava-chips');
  const clipped = await f.evaluate(el => [...el.querySelectorAll('select, input:not(.desk-hp)')].filter(c => c.scrollWidth > c.clientWidth + 1).map(c => c.id));
  expect(clipped).toEqual([]);
});

test('1240, 1440 and 1920 px: the strip stays one row, inside the page, at the hero\'s lower edge', async ({ page }) => {
  for (const width of [1240, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(PAGE, { waitUntil: 'networkidle' });
    const [hero, strip] = await Promise.all([box(page, HERO), box(page, '#initiate-trade form')]);
    expect(strip.right, `${width}px`).toBeLessThanOrEqual(width);
    expect(strip.height, `${width}px`).toBeLessThanOrEqual(170);
    expect(strip.y, `${width}px`).toBeGreaterThanOrEqual(hero.bottom - 40);
    const ys = await page.evaluate(() => [...document.querySelectorAll('#initiate-trade select, #initiate-trade input:not(.desk-hp), #initiate-trade button[type="submit"]')].map(el => Math.round(el.getBoundingClientRect().top)));
    expect(Math.max(...ys) - Math.min(...ys), `${width}px`).toBeLessThanOrEqual(12);
    expect(await noOverflow(page), `${width}px`).toBe(true);
  }
});

test('under 1240 px: the intro on its own row with the controls in one row below from 1000 px; two columns below that', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const rows = () => page.evaluate(() => {
    const top = el => Math.round(el.getBoundingClientRect().top);
    const root = document.querySelector('#initiate-trade form');
    const field = text => root.querySelector(`[id="${[...root.querySelectorAll('label')].find(l => l.textContent.trim() === text)?.htmlFor}"]`);
    return { intro: top(root.querySelector('h2')), product: top(field('Product')), destination: top(field('Destination')), amount: top(field('Estimated volume')), button: top(root.querySelector('button[type="submit"]')) };
  });
  const wide = await rows();
  expect(wide.product).toBeGreaterThan(wide.intro + 30);
  expect(Math.abs(wide.destination - wide.product)).toBeLessThanOrEqual(4);
  expect(Math.abs(wide.amount - wide.product)).toBeLessThanOrEqual(4);
  expect(await noOverflow(page)).toBe(true);

  await page.setViewportSize({ width: 800, height: 900 });
  const narrow = await rows();
  // Two columns: product and destination share a row, the volume and Continue the next.
  expect(Math.abs(narrow.destination - narrow.product)).toBeLessThanOrEqual(4);
  expect(narrow.amount).toBeGreaterThan(narrow.product + 40);
  expect(Math.abs(narrow.button - narrow.amount)).toBeLessThanOrEqual(30);
  expect(await noOverflow(page)).toBe(true);
});

test('no phone button on a desktop, however far the buyer scrolls', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const bar = page.locator('[data-sticky-supply-cta]');
  await expect(bar).toBeHidden();
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 2500); });
  await expect.poll(() => bar.evaluate(el => /** @type {HTMLElement} */ (el).hidden)).toBe(false);
  await expect(bar).toBeHidden();
  expect(await bar.evaluate(el => getComputedStyle(el).display)).toBe('none');
});

test('the Trade Desk row appears with the first answer, below the strip, and nothing above it moves', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const measure = async () => ({ hero: await box(page, HERO), strip: await box(page, '#initiate-trade form') });
  const before = await measure();
  await form(page).getByLabel('Product', { exact: true }).selectOption('bananas');
  await expect(page.locator('#initiate-trade').getByRole('button', { name: 'Open HMV Trade Desk' })).toBeVisible();
  const after = await measure();
  expect(after).toEqual(before);
  expect((await box(page, '#initiate-trade aside')).y).toBeGreaterThanOrEqual(after.strip.bottom);
});

test('the second step and the received state stay in the same card, compact, inside the page', async ({ page }) => {
  await page.route('**/api/inquiry', route => route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-STRIP1' }) }));
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const f = form(page);
  await f.getByLabel('Product', { exact: true }).selectOption('dried-cassava-chips');
  await f.getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await f.getByLabel('Estimated volume', { exact: true }).fill('500');
  const hero = await box(page, HERO);
  await f.getByRole('button', { name: 'Continue' }).click();
  await expect(f.getByRole('heading', { name: 'Your contact details' })).toBeFocused();
  // Company and work email side by side; the same hero above it.
  const pair = await page.evaluate(() => ['contact.company', 'contact.email'].map(id => Math.round(document.querySelector(`#initiate-trade [id$="${id}"]`).getBoundingClientRect().top)));
  expect(Math.abs(pair[0] - pair[1])).toBeLessThanOrEqual(2);
  expect((await box(page, HERO)).height).toBe(hero.height);
  expect(await noOverflow(page)).toBe(true);
  await f.getByLabel('Company', { exact: true }).fill('Example Foods B.V.');
  await f.getByLabel('Work email', { exact: true }).fill('buyer@example.com');
  await f.getByLabel('HMV may process this inquiry and reply to me.').check();
  await f.getByRole('button', { name: 'Send Request' }).click();
  const done = page.locator('#initiate-trade').getByRole('region', { name: 'Request received' });
  await expect(done).toContainText('HMV-2026-STRIP1');
  // The received state is one short row, the reference visible and copyable, not a panel.
  expect((await box(page, '#initiate-trade section')).height).toBeLessThanOrEqual(200);
  await expect(done.getByRole('button', { name: 'Submit another request' })).toBeVisible();
  expect(await noOverflow(page)).toBe(true);
});
