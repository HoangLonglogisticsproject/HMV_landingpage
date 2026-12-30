// @ts-check
import { existsSync } from 'node:fs';
import path from 'node:path';
import { test, expect } from '../support/e2e.js';

/**
 * The U.S. import page of HMV AgriTrade (/ecosystem/agri-trade/imports/us, /vi/…), prepared and not published: this build is a review
 * copy (src/next/pageOpen.ts), so it is open and noindex. The classification itself is in the unit tests; here, the way in, the two
 * sides of the trade and what survives a language switch, on desktop and on a phone. No request may leave for an endpoint.
 */
const EN = '/ecosystem/agri-trade/imports/us';
const LANGS = [
  { lang: 'vi', path: `/vi${EN}`, brand: '/vi/ecosystem/agri-trade', other: EN, h1: 'Ngô và đậu nành nhập khẩu từ Mỹ', supply: 'Chào hàng từ Mỹ', status: 'đậu nành không biến đổi gen', view: /^Xem quy cách/, search: 'dau nanh', next: 'Tiếp tục', prepare: { buyer: 'Soạn yêu cầu thu mua', supplier: 'Soạn hồ sơ chào hàng' }, back: 'Quay lại', close: 'Đóng', switch: 'English', sample: 'Điền thông tin giả', send: 'Gửi thử (mô phỏng)', done: 'Đã mô phỏng. Chưa gửi tới HMV.', enlarge: 'Xem ảnh lớn' },
  { lang: 'en', path: EN, brand: '/ecosystem/agri-trade', other: `/vi${EN}`, h1: 'U.S. corn and soybeans for Vietnam', supply: 'Submit a supplier offer', status: 'non gmo soybeans', view: /^View specifications/, search: 'tofu', next: 'Continue', prepare: { buyer: 'Prepare a buying request', supplier: 'Prepare an offer' }, back: 'Back', close: 'Close', switch: 'Tiếng Việt', sample: 'Use made-up details', send: 'Simulate sending', done: 'Simulated. Not sent to HMV.', enlarge: 'Enlarge photograph' },
];
const FONTS = path.join(import.meta.dirname, '../next-visual/fonts');
const panel = page => page.locator('[data-import-dialog]');
const pick = (page, group, value) => panel(page).locator(`#import-${group}-legend + [role=radiogroup] button[value="${value}"]`);
const chosen = (page, group) => panel(page).locator(`#import-${group}-legend + [role=radiogroup] button[aria-checked=true]`);
const card = (page, id) => page.locator(`[data-product="${id}"]`);

for (const c of LANGS) {
  test.describe(c.lang, () => {
    /** @type {string[]} */
    let sent;
    test.beforeEach(async ({ page }) => {
      sent = [];
      page.on('request', request => {
        const url = new URL(request.url());
        // The map of the footer talks to Google on every page.
        if (!url.hostname.endsWith('.google.com') && !url.hostname.endsWith('.googleapis.com') && (request.method() !== 'GET' || url.pathname.startsWith('/api/'))) sent.push(`${request.method()} ${request.url()}`);
      });
    });
    test.afterEach(() => expect(sent, 'nothing is sent from this page').toEqual([]));

    test('from HMV AgriTrade to the page by its menu; the exports stay where they were', async ({ page }) => {
      await page.goto(c.brand, { waitUntil: 'networkidle' });
      const menu = page.locator('[data-trade-menu]');
      await menu.locator('summary').focus();
      await page.keyboard.press('Enter');
      await expect(menu.locator(`a[href="${c.brand}/products"]`)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(menu.locator('a').first()).toBeHidden();
      await expect(menu.locator('summary')).toBeFocused();
      await menu.locator('summary').click();
      await menu.locator(`a[href="${c.path}"]`).click();
      await expect(page).toHaveURL(new RegExp(`${c.path}$`));
      await expect(page.locator('h1')).toHaveText(c.h1);
    });

    test('a review copy: open, never indexed, readable without a script, no Trade Desk', async ({ page, request }) => {
      const response = await request.get(c.path);
      expect(response.headers()['x-robots-tag']).toContain('noindex');
      const html = await response.text();
      for (const words of c.lang === 'vi' ? ['Độc tố nấm mốc', 'Hàm lượng dầu', 'Giống và niên vụ', 'Đặc tính hạt'] : ['Mycotoxins', 'Oil content', 'Variety and crop year', 'Kernel characteristics']) expect(html).toContain(words);
      await page.goto(c.path);
      await expect(page.locator('html')).toHaveAttribute('lang', c.lang);
      await expect(page.getByRole('button', { name: /Trade Desk/ })).toHaveCount(0);
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
      }
    });

    // The words change their width as the web fonts arrive, the headings' last (Poppins stands in for them): a row that breaks only then
    // pushes the photograph, or the catalogue, down and up again.
    test('on a phone the menu keeps its row, whichever font has arrived', async ({ page }) => {
      let late = true;
      await page.route(/^https:\/\/fonts\.googleapis\.com\/css2\?/, route => route.fulfill({ path: path.join(FONTS, 'css2.css'), contentType: 'text/css; charset=utf-8' }));
      await page.route(/^https:\/\/fonts\.gstatic\.com\//, route => {
        const file = new URL(route.request().url()).pathname;
        return late && file.includes('jakarta') ? route.abort() : route.fulfill({ path: path.join(FONTS, file), contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' } });
      });
      for (late of [true, false]) {
        for (const [address, from] of /** @type {const} */ ([[c.path, 412], [c.brand, Infinity], [`${c.brand}/products`, Infinity]])) {
          await page.goto(address);
          await page.evaluate(() => document.fonts.ready);
          for (const width of [320, 344, 360, 375, 390, 412, 430]) {
            await page.setViewportSize({ width, height: 800 });
            const { beside, inside } = await page.locator('nav:has(> [data-trade-menu])').evaluate(menu => {
              const { top, right } = menu.getBoundingClientRect();
              return { beside: top < (menu.previousElementSibling?.getBoundingClientRect().bottom ?? 0), inside: right <= innerWidth };
            });
            expect({ beside, inside }, `${address} ${width}px, ${late ? 'before' : 'after'} the headings' font`).toEqual({ beside: width >= from, inside: true });
          }
        }
      }
    });

    test('a buyer: product, application, status asked and never assumed, a simulated classification', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await page.locator('#products input[type=search]').fill(c.search);
      await expect(card(page, 'corn')).toHaveCount(0);
      await card(page, 'soy').getByRole('button', { name: c.view }).click();
      // Neither the application nor the side is chosen for them; what is missing is asked for, one after the other.
      for (const group of ['use', 'role']) await expect(chosen(page, group)).toHaveCount(0);
      const on = panel(page).getByRole('button', { name: c.next, exact: true });
      await on.click();
      await expect(page.locator('#import-use')).toBeFocused();
      await pick(page, 'use', 'SOY_FOOD').click();
      await on.click();
      await expect(page.locator('#import-role')).toBeFocused();
      await pick(page, 'role', 'buyer').click();
      await expect(chosen(page, 'status')).toHaveCount(0);
      await panel(page).getByRole('button', { name: c.prepare.buyer }).click();
      await expect(page.locator('#import-status')).toBeFocused();
      await pick(page, 'status', 'NON').click();
      await panel(page).getByRole('button', { name: c.prepare.buyer }).click();
      const trial = page.locator('[data-trial]');
      await page.getByRole('button', { name: c.sample }).click();
      await page.getByRole('button', { name: c.send }).click();
      await expect(page.locator('#import-consent-error')).toBeVisible();
      await page.locator('#import-consent').click();
      await page.getByRole('button', { name: c.send }).click();
      await expect(trial).toContainText(c.done);
      await expect(trial).toContainText('BUYER_INTEREST · SOY_FOOD · REQUIREMENT NON_GMO_REQUIRED · PENDING_REVIEW');
      expect(page.url()).not.toMatch(/SOY|NON|test/i);
      // Back to the choices, then the other side of the trade: nothing of the buyer's is left.
      await panel(page).getByRole('button', { name: c.back, exact: true }).click();
      await expect(pick(page, 'status', 'NON')).toHaveAttribute('aria-checked', 'true');
      await pick(page, 'role', 'supplier').click();
      await expect(chosen(page, 'status')).toHaveCount(0);
      await pick(page, 'status', 'GM').click();
      await panel(page).getByRole('button', { name: c.prepare.supplier }).click();
      await expect(page.locator('#import-company')).toHaveValue('');
      await expect(page.locator('#import-evidence')).toHaveCount(0);
    });

    test('a search for Non-GMO is answered with what the status asks for, on the way to the product', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await page.locator('#products input[type=search]').fill(c.status);
      await expect(card(page, 'corn')).toHaveCount(0);
      await expect(card(page, 'soy')).toBeVisible();
      await page.locator('[data-status-note] a').click();
      await expect(page.locator('#gmo h2')).toBeInViewport();
    });

    test('a U.S. supplier sent to the page by its own address chooses the product first; the role can be changed, the campaign stays', async ({ page }) => {
      await page.goto(`${c.path}?utm_source=email&utm_campaign=us_suppliers#supplier`, { waitUntil: 'networkidle' });
      await expect(pick(page, 'role', 'supplier')).toHaveAttribute('aria-checked', 'true');
      await expect(page).toHaveURL(new RegExp(`${c.path}\\?utm_source=email&utm_campaign=us_suppliers$`));
      await pick(page, 'role', 'buyer').click();
      await expect(pick(page, 'role', 'buyer')).toHaveAttribute('aria-checked', 'true');
      await page.goBack();
      await expect(panel(page)).toHaveCount(0);
      await expect(page.locator('h1')).toHaveText(c.h1);
      await page.reload({ waitUntil: 'networkidle' });
      await expect(panel(page)).toHaveCount(0);
    });

    test('a U.S. supplier goes straight to the offer', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: c.supply }).first().click();
      await expect(pick(page, 'role', 'supplier')).toHaveAttribute('aria-checked', 'true');
      await panel(page).locator('ul button').first().click();
      await expect(pick(page, 'role', 'supplier')).toHaveAttribute('aria-checked', 'true');
      await pick(page, 'use', 'CORN_FOOD').click();
      await pick(page, 'status', 'UNKNOWN').click();
      await panel(page).getByRole('button', { name: c.prepare.supplier }).click();
      await page.getByRole('button', { name: c.sample }).click();
      await page.locator('#import-consent').click();
      await page.getByRole('button', { name: c.send }).click();
      await expect(page.locator('[data-trial]')).toContainText('SUPPLIER_INTRO · CORN_FOOD · DECLARATION UNCONFIRMED · MANUAL_REVIEW');
    });

    test('without the code of the form the page stays, says so, and loads again with what was chosen', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await card(page, 'soy').getByRole('button', { name: c.view }).click();
      await pick(page, 'use', 'SOY_FOOD').click();
      await pick(page, 'role', 'buyer').click();
      await pick(page, 'status', 'NON').click();
      // The connection dropped, or the site was updated since the page was opened.
      await page.route('**/_next/static/**', route => route.abort());
      await panel(page).getByRole('button', { name: c.prepare.buyer }).click();
      const told = panel(page).getByRole('alert');
      await expect(told).toContainText(c.lang === 'vi' ? 'Chưa mở được biểu mẫu.' : 'The form could not be opened.');
      await page.unroute('**/_next/static/**');
      await Promise.all([page.waitForEvent('load'), told.getByRole('button').click()]);
      // Back at the product, as after a language switch.
      await expect(chosen(page, 'status')).toHaveAttribute('value', 'NON');
      await panel(page).getByRole('button', { name: c.prepare.buyer }).click();
      await expect(page.locator('#import-company')).toBeVisible();
    });

    test('Escape, the close button and the browser’s Back close the panel and return to the product', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      const opener = card(page, 'corn').getByRole('button', { name: c.view });
      for (const close of [() => page.keyboard.press('Escape'), () => panel(page).getByRole('button', { name: c.close, exact: true }).click(), () => page.goBack()]) {
        await opener.click();
        await expect(panel(page)).toBeVisible();
        await close();
        await expect(panel(page)).toHaveCount(0);
        await expect(opener).toBeFocused();
        await expect(page).toHaveURL(new RegExp(`${c.path}$`));
      }
    });

    test('the other language keeps the side, the product, the application and the status, never what was typed', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await card(page, 'soy').getByRole('button', { name: c.view }).click();
      await pick(page, 'role', 'supplier').click();
      await pick(page, 'use', 'SOY_EDIBLE_OIL').click();
      await pick(page, 'status', 'GM').click();
      await panel(page).getByRole('button', { name: c.prepare.supplier }).click();
      await page.locator('#import-company').fill('Secret Company');
      await panel(page).getByRole('button', { name: c.switch }).click();
      await page.waitForURL(url => url.pathname === c.other);
      for (const [group, value] of [['role', 'supplier'], ['use', 'SOY_EDIBLE_OIL'], ['status', 'GM']]) await expect(pick(page, group, value)).toHaveAttribute('aria-checked', 'true');
      expect(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }]))).not.toMatch(/Secret|SOY/);
    });

    test('photographs open whole, also from the panel', async ({ page }) => {
      // They wait for HMV's approval outside the repository: a clean checkout, CI's included, has none to open until they are committed.
      test.skip(!existsSync('public/media/agri-imports'), 'a checkout without the photographs that wait for approval');
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await page.getByRole('button', { name: /Virginia/ }).first().click();
      await expect(page.getByRole('dialog').locator('figcaption')).toContainText('Lance Cheung');
      await page.keyboard.press('Escape');
      await card(page, 'corn').getByRole('button', { name: c.view }).click();
      await panel(page).locator(`button[title="${c.enlarge}"]`).click();
      await expect(page.getByRole('dialog').last().locator('figcaption')).toContainText('Bill Carrier');
      await page.keyboard.press('Escape');
      await expect(panel(page)).toBeVisible();
    });

    test('printing prints the checklist alone', async ({ page }) => {
      await page.goto(c.path, { waitUntil: 'networkidle' });
      await card(page, 'corn').getByRole('button', { name: c.view }).click();
      await expect(panel(page)).toBeVisible();
      await page.emulateMedia({ media: 'print' });
      await expect(page.locator('[data-print-sheet]')).toBeVisible();
      await expect(page.locator('h1')).toBeHidden();
      await expect(panel(page)).toBeHidden();
    });
  });
}

for (const c of LANGS) {
  test(`${c.lang}: the campaign of the first page of the visit reaches the record, from this page or an earlier one`, async ({ page }) => {
    const campaign = 'utm_source=linkedin&utm_medium=social&utm_campaign=us_import_soy';
    const record = async () => {
      await card(page, 'soy').getByRole('button', { name: LANGS.find(l => page.url().endsWith(l.path) || page.url().includes(`${l.path}?`)).view }).click();
      await pick(page, 'use', 'SOY_FOOD').click();
      await pick(page, 'role', 'buyer').click();
      await pick(page, 'status', 'GM').click();
      await panel(page).getByRole('button', { name: /buying request|Soạn yêu cầu/ }).click();
      await page.getByRole('button', { name: /made-up details|thông tin giả/ }).click();
      await page.locator('#import-consent').click();
      await page.getByRole('button', { name: /Simulate sending|Gửi thử/ }).click();
      return page.locator('[data-trial] dl');
    };
    await page.goto(`${c.path}?${campaign}`, { waitUntil: 'networkidle' });
    // The other language is another document: the first arrival stays.
    await page.goto(`${c.other}?utm_source=facebook&utm_campaign=later`, { waitUntil: 'networkidle' });
    await expect(await record()).toContainText(`Landing Page${c.path}UTMlinkedin / social / us_import_soy`);
    await page.evaluate(() => sessionStorage.clear());
    await page.goto(`${c.brand}?${campaign}`, { waitUntil: 'networkidle' });
    await page.goto(c.path, { waitUntil: 'networkidle' });
    await expect(await record()).toContainText(`Landing Page${c.brand}UTMlinkedin / social / us_import_soy`);
  });
}

test('an unknown market is a 404', async ({ request }) => {
  expect((await request.get('/ecosystem/agri-trade/imports/xx')).status()).toBe(404);
});
