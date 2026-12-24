// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * HMV AgriTrade on a phone (375×667; collected only by the chromium-mobile project): the first screen leads to the form, and
 * the sticky "Request a quotation" shows only after the buyer has scrolled past it, goes while the form is in view and at
 * the closing call to action, and brings the buyer back to the same form. One floating action at a time: the Trade Desk's
 * launcher makes way for it.
 */
const PAGE = '/ecosystem/agri-trade';
const HERO = 'section[aria-labelledby="page-title"]';
const form = page => page.locator('#initiate-trade form');
const sticky = page => page.locator('[data-sticky-supply-cta]');
const stickyButton = page => sticky(page).getByRole('button', { name: 'Request a quotation' });
const launcher = page => page.getByRole('button', { name: 'HMV Trade Desk', exact: true });
const noSidewaysScroll = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
/** Scrolls so that `selector`'s top is `offset` px below the viewport's top, instantly. */
const scrollTo = (page, selector, offset = 0) => page.evaluate(([sel, off]) => {
  document.documentElement.style.scrollBehavior = 'auto';
  scrollTo(0, /** @type {HTMLElement} */ (document.querySelector(sel)).getBoundingClientRect().top + scrollY - off);
}, [selector, offset]);

test('the first screen has the brand, its statement and the way to the form; the photograph, then the Quick RFQ, follow', async ({ page }) => {
  for (const [path, name] of [[PAGE, 'Request a quotation'], [`/vi${PAGE}`, 'Yêu cầu báo giá']]) {
    for (const [width, height] of [[360, 640], [375, 667], [390, 844], [430, 932]]) {
      await page.setViewportSize({ width, height });
      await page.goto(path, { waitUntil: 'networkidle' });
      const where = `${path} ${width}×${height}`;
      const button = page.locator(HERO).getByRole('button', { name });
      await expect(page.locator('h1'), where).toBeInViewport({ ratio: 1 });
      await expect(button, where).toBeInViewport({ ratio: 1 });
      await expect(sticky(page), where).toBeHidden();
      expect(await noSidewaysScroll(page), where).toBe(true);
      const s = await page.evaluate(hero => {
        const r = sel => { const b = document.querySelector(sel).getBoundingClientRect(); return { top: b.top + scrollY, bottom: b.bottom + scrollY, left: b.left, right: b.right }; };
        return { action: r(`${hero} button`), photo: r(`${hero} img`), card: r('#initiate-trade form'), first: r('#initiate-trade select') };
      }, HERO);
      expect(s.photo.top, where).toBeGreaterThanOrEqual(s.action.bottom);
      expect(s.card.top, where).toBeGreaterThanOrEqual(s.photo.bottom);
      expect(s.card.top - s.photo.bottom, where).toBeLessThanOrEqual(80);
      // The first control directly under the card's heading, the card inside the page's width.
      expect(s.first.top - s.card.top, where).toBeLessThanOrEqual(280);
      expect(s.card.left, where).toBeGreaterThanOrEqual(0);
      expect(s.card.right, where).toBeLessThanOrEqual(width);
    }
  }
});

test('"Request a quotation" takes the buyer down to the form: the first question is on screen and focused', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await page.locator(HERO).getByRole('button', { name: 'Request a quotation' }).click();
  const first = form(page).getByLabel('Product', { exact: true });
  await expect(first).toBeFocused();
  await expect(first).toBeInViewport({ ratio: 1 });
  expect(await noSidewaysScroll(page)).toBe(true);
});

test('the controls are comfortable: nothing under 44 px to touch, fields at 16 px (no zoom on focus)', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const found = await form(page).evaluate(el => [...el.querySelectorAll('input:not(.desk-hp), select, button')]
    .filter(c => c.getClientRects().length)
    .map(c => ({
      name: c.id || c.textContent?.trim() || c.tagName,
      height: Math.round(c.getBoundingClientRect().height),
      field: !(c instanceof HTMLButtonElement),
      font: Number.parseFloat(getComputedStyle(c).fontSize),
    })));
  expect(found.length).toBeGreaterThanOrEqual(5);
  expect(found.filter(c => c.height < 44)).toEqual([]);
  expect(found.filter(c => c.field && c.font < 16)).toEqual([]);
});

test('sticky: absent at the top, there once the form is behind the buyer, gone while the form is in view; the launcher makes way for it', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await expect(sticky(page)).toBeHidden();
  await expect(launcher(page)).toBeVisible();
  // Still at the top, part of the form below the fold: nothing to return to yet.
  await scrollTo(page, '#initiate-trade', 400);
  await expect(sticky(page)).toBeHidden();

  // Past the form (the catalogue): the button shows, at the bottom edge, a real touch target, clear of the screen's edge.
  await scrollTo(page, '#products', 0);
  await expect(sticky(page)).toBeVisible();
  await expect(launcher(page)).toBeHidden();
  // Measured at rest: with normal motion it eases in over a few hundred milliseconds.
  await sticky(page).evaluate(el => Promise.all(el.getAnimations({ subtree: true }).map(a => a.finished)));
  const box = /** @type {{ x: number, y: number, width: number, height: number }} */ (await stickyButton(page).boundingBox());
  const viewport = /** @type {{ width: number, height: number }} */ (page.viewportSize());
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
  expect(viewport.height - (box.y + box.height)).toBeGreaterThanOrEqual(12);
  expect(await noSidewaysScroll(page)).toBe(true);

  // Back up to the form: it goes. Down again, further: it comes back.
  await scrollTo(page, '#initiate-trade', 120);
  await expect(sticky(page)).toBeHidden();
  await expect(launcher(page)).toBeVisible();
  await scrollTo(page, '#customers', 0);
  await expect(sticky(page)).toBeVisible();
});

test('sticky: a jump past a form that started below the fold (a small phone) still shows it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 480 });
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  // The form is below the fold here: it is never in view before or after the jump.
  expect(await page.evaluate(() => document.querySelector('#initiate-trade')?.getBoundingClientRect().top)).toBeGreaterThan(480);
  await expect(sticky(page)).toBeHidden();
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, 3500); });
  await expect(sticky(page)).toBeVisible();
  await stickyButton(page).click();
  await expect(form(page).getByLabel('Product', { exact: true })).toBeFocused();
  await expect(sticky(page)).toBeHidden();
});

test('sticky: on a phone only: at 600 px it shows, from 601 px (a tablet) never, however far the buyer has scrolled', async ({ page }) => {
  for (const [width, phone] of /** @type {[number, boolean][]} */ ([[600, true], [601, false], [768, false], [900, false]])) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(PAGE, { waitUntil: 'networkidle' });
    await scrollTo(page, '#products', 0);
    // Past the form and short of the closing call to action: the button's state is "shown" at every width...
    await expect.poll(() => sticky(page).evaluate(el => /** @type {HTMLElement} */ (el).hidden), { message: `state at ${width}px` }).toBe(false);
    // ...and the stylesheet decides whether a phone sees it; the launcher is there whenever the button is not.
    await expect(sticky(page)).toBeVisible({ visible: phone });
    await expect(launcher(page)).toBeVisible({ visible: !phone });
  }
});

test('sticky: it takes the buyer back to the same form, with what they typed, focused; no popup, no history entry', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  const f = form(page);
  await f.getByLabel('Product', { exact: true }).selectOption('dried-cassava-chips');
  await f.getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await f.getByLabel('Estimated volume', { exact: true }).fill('500');
  await page.evaluate(() => { document.querySelector('#initiate-trade form')?.setAttribute('data-mounted-once', 'yes'); });
  const history = await page.evaluate(() => window.history.length);

  await scrollTo(page, '#customers', 0);
  await expect(sticky(page)).toBeVisible();
  await stickyButton(page).click();

  await expect(f.getByLabel('Product', { exact: true })).toBeFocused();
  await expect(f.getByLabel('Product', { exact: true })).toBeInViewport();
  await expect(f.getByLabel('Destination', { exact: true })).toHaveValue('Busan, South Korea');
  await expect(f.getByLabel('Estimated volume', { exact: true })).toHaveValue('500');
  await expect(f).toHaveAttribute('data-mounted-once', 'yes');
  // The form is in view again: the button is gone. No dialog, no new history entry, the address unchanged.
  await expect(sticky(page)).toBeHidden();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await page.evaluate(() => window.history.length)).toBe(history);
  expect(new URL(page.url()).hash).toBe('');
  expect((await page.evaluate(() => /** @type {any} */ (window).dataLayer ?? [])).at(-1)).toEqual({ event: 'home_supply_plan_click', source: 'sticky', locale: 'en' });

  // On the contact step the button returns the buyer to that step.
  await f.getByRole('button', { name: 'Continue' }).click();
  await f.getByLabel('Company', { exact: true }).fill('Example Foods B.V.');
  await scrollTo(page, '#customers', 0);
  await expect(sticky(page)).toBeVisible();
  await stickyButton(page).click();
  await expect(f.getByRole('heading', { name: 'Where should HMV contact you?' })).toBeFocused();
  await expect(f.getByLabel('Company', { exact: true })).toHaveValue('Example Foods B.V.');
});

test('sticky: gone from the closing call to action on, so it never covers the end of the page', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await scrollTo(page, '#customers', 0);
  await expect(sticky(page)).toBeVisible();
  await scrollTo(page, '[data-final-cta]', 300);
  await expect(sticky(page)).toBeHidden();
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
  await expect(sticky(page)).toBeHidden();
  // The launcher is back, and the footer's last line (the rights and the privacy notice) stays clear of it.
  const [button, privacy] = await Promise.all([launcher(page).boundingBox(), page.locator('footer a[href="/privacy"]').boundingBox()]);
  expect(button && privacy && (privacy.x + privacy.width <= button.x || privacy.y + privacy.height <= button.y || privacy.y >= button.y + button.height)).toBe(true);
});

test('sticky, normal motion: it eases in; with reduced motion it does not animate', async ({ page, browser, baseURL }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await scrollTo(page, '#products', 0);
  await expect(sticky(page)).toBeVisible();
  expect(await sticky(page).evaluate(el => getComputedStyle(el).animationName)).not.toBe('none');

  const context = await browser.newContext({ reducedMotion: 'reduce', baseURL, viewport: { width: 375, height: 667 } });
  const calm = await context.newPage();
  await calm.goto(PAGE, { waitUntil: 'networkidle' });
  await scrollTo(calm, '#products', 0);
  await expect(sticky(calm)).toBeVisible();
  expect(await sticky(calm).evaluate(el => getComputedStyle(el).animationName)).toBe('none');
  await context.close();
});

test('the Trade Desk is not blocked by the button: it opens over it and closes back to the page', async ({ page }) => {
  await page.goto(PAGE, { waitUntil: 'networkidle' });
  await scrollTo(page, '#products', 0);
  await expect(sticky(page)).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('open-hmv-trade-desk', { detail: { source: 'test' } })));
  const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
  await expect(desk).toBeVisible();
  const top = await page.evaluate(() => {
    const bar = /** @type {HTMLElement} */ (document.querySelector('[data-sticky-supply-cta]')).getBoundingClientRect();
    const hit = document.elementFromPoint(bar.left + bar.width / 2, bar.top + bar.height / 2);
    return !!hit?.closest('[role="dialog"], .desk-overlay');
  });
  expect(top).toBe(true);
  await page.keyboard.press('Escape');
  await expect(desk).toBeHidden();
});
