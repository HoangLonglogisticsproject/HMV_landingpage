// @ts-check
import { test, expect } from '../support/e2e.js';
import { localizePath } from '../../src/i18n/routes.js';

/**
 * Site-level checks that the retired Vite suite (tests/*.spec.js) held and the other Next.js suites do not: the contact form and
 * its "draft prepared, never sent" copy, the footer, browser history, a hash deep link, and zero runtime errors on the key
 * pages in both languages with every image loaded. Everything else the Vite suite covered is in the files beside this one
 * (routes and SEO: next.spec.js; language: language-switch.desktop.spec.js; CMS: tests/next-cms; Trade Desk and Quick RFQ:
 * trade-desk.spec.js, quick-rfq.spec.js, agri-trade.spec.js).
 */

for (const [lang, path] of [['en', '/contact'], ['vi', '/vi/contact']]) {
  test(`${lang} contact page: both inquiry forms have their fields, and nothing claims an inquiry was received before one was sent`, async ({ page }) => {
    await page.goto(path);
    const agriculture = page.locator('form.rfq-form');
    await expect(agriculture).toBeVisible();
    for (const field of ['select[id$="-product"]', 'input[id$="-destination"]', 'input[id$="-volume.amount"]']) await expect(agriculture.locator(field)).toBeAttached();
    const logistics = page.locator('section[hidden]').filter({ has: page.locator('[name="cargo"]') }).locator('form');
    for (const field of ['origin', 'destination', 'cargo', 'volume', 'company', 'email']) await expect(logistics.locator(`[name="${field}"]`)).toBeAttached();
    const text = (await page.locator('body').innerText()).toLowerCase();
    expect(text).not.toMatch(/(has been|was|is) (received|sent)|đã tiếp nhận|đã gửi/);
  });
}

test('the footer carries the HMV Global identity and rights line', async ({ page }) => {
  await page.goto('/about');
  const footer = page.locator('footer').first();
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toBeVisible();
  await expect(footer).toContainText(/HMV Global/i);
  await expect(footer).toContainText(/All rights reserved/i);
});

test('browser back and forward keep the page identity', async ({ page }) => {
  await page.goto('/');
  await page.goto('/about');
  await page.goto('/supply-chain');
  await page.goBack();
  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator('h1').first()).toHaveText(/about hmv/i);
  await page.goForward();
  await expect(page).toHaveURL(/\/supply-chain$/);
  await expect(page.locator('h1').first()).toHaveText(/supply chain/i);
  await page.goBack();
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
});

test('a hash deep link reaches its section: /supply-chain#steps', async ({ page }) => {
  await page.goto('/supply-chain#steps');
  const section = page.locator('#steps');
  await expect(section).toBeAttached();
  await expect(page.locator('h1').first()).toBeAttached();
  // The browser scrolls to the anchor on load: its section is in or near the first viewport after the jump.
  await expect.poll(async () => section.evaluate(el => Math.abs(el.getBoundingClientRect().top)), { timeout: 5000 }).toBeLessThan(400);
});

// Key pages, English and Vietnamese: no uncaught error, no console error, the main landmark and one h1 present, every image
// loaded (below the fold included: the images are made eager first).
const SMOKE = [
  ['/', /international b2b trade ecosystem/i], ['/ecosystem', /four specialised brands/i], ['/ecosystem/agri-trade', /hmv agritrade/i], ['/logistics', /hmv border trade/i],
  ['/trade-solutions', /hmv sourcing/i], ['/ecosystem/commerce-network', /hmv commerce network/i], ['/supply-chain', /supply chain/i], ['/corridors', /trade corridors/i],
  ['/about', /about hmv/i], ['/contact', /your next trade starts here/i], ['/ecosystem/agri-trade/products', /product catalogue/i], ['/products/fresh-fruit', /fresh fruit/i],
  ['/products/bananas', /banana/i], ['/products/passion-fruit', /passion fruit/i], ['/insights', /hmv insights/i], ['/packaging-logistics', /packaging/i],
];
const harmless = text => /favicon\.ico|Download the React DevTools/.test(text);

for (const [path, h1] of SMOKE) {
  for (const prefix of ['', '/vi']) {
    const url = localizePath(path, prefix ? 'vi' : 'en');
    test(`smoke ${url}: no runtime error, one h1, every image loads`, async ({ page }) => {
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error' && !harmless(message.text())) errors.push(message.text()); });
      await page.goto(url, { waitUntil: 'networkidle' });
      await expect(page.locator('main#main-content')).toBeVisible();
      await expect(page.locator('h1')).toHaveCount(1);
      if (!prefix) await expect(page.locator('h1')).toHaveText(h1);
      const broken = await page.evaluate(async () => {
        const images = [...document.images];
        for (const image of images) image.loading = 'eager';
        await Promise.all(images.map(image => (image.complete ? 0 : new Promise(done => { image.onload = image.onerror = done; }))));
        return images.filter(image => !image.naturalWidth && !/\.svg(\?|$)/.test(image.currentSrc)).map(image => image.currentSrc.slice(-60));
      });
      expect(broken, 'images that did not load').toEqual([]);
      expect(errors, 'runtime errors').toEqual([]);
    });
  }
}
