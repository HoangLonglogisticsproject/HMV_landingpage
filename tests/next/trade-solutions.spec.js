// @ts-check
import { test, expect } from '../support/e2e.js';
import { abs, head, tags } from './html.js';

/**
 * HMV Global Sourcing (/trade-solutions, one of the four brands): the server HTML and its SEO, the call to action (a sourcing
 * request on the Trade Desk; no request is sent by opening it), agricultural buyers sent to HMV Global AgriTrade, the in-page link
 * to the steps with who does what, the Chinese procurement page, the buyers' guides, and the layout from 320 px.
 */
const PAGES = [
  {
    lang: 'en', path: '/trade-solutions', h1: 'HMV Global Sourcing Global sourcing and B2B trade support, across product groups', title: 'Global Sourcing Company in Vietnam',
    request: 'Send a sourcing request', description: 'Product description', steps: 'How we organise a trade',
  },
  {
    lang: 'vi', path: '/vi/trade-solutions', h1: 'HMV Global Sourcing Tìm nguồn hàng toàn cầu và hỗ trợ giao dịch B2B đa ngành', title: 'Tìm nguồn hàng & nhà cung cấp B2B quốc tế',
    request: 'Gửi yêu cầu tìm nguồn hàng', description: 'Mô tả sản phẩm', steps: 'Cách HMV tổ chức một giao dịch',
  },
];

for (const p of PAGES) {
  const prefix = p.lang === 'vi' ? '/vi' : '';

  test(`${p.path}: 200, one h1, title, self canonical, reciprocal hreflang, the sections in the server HTML`, async ({ request }) => {
    const res = await request.get(p.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.lang, h.title, h.h1, h.canonical]).toEqual([p.lang, `${p.title} | HMV Global Sourcing`, p.h1, abs(p.path)]);
    expect(h.description.length).toBeLessThanOrEqual(160);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(h.hreflang).toEqual({ en: abs('/trade-solutions'), vi: abs('/vi/trade-solutions'), 'x-default': abs('/trade-solutions') });
    for (const id of ['customers', 'product-groups', 'problems', 'chinese', 'process', 'scope', 'why-hmv', 'guides']) expect(html).toContain(`id="${id}"`);
    // Within <main> (the header and the footer have their own Contact link): the request goes to the Trade Desk, never to
    // the Contact page's agricultural lane; agricultural buyers are sent to the catalogue of HMV Global AgriTrade.
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const hrefs = tags(main, 'a').map(a => a.href);
    expect(hrefs.filter(href => href === `${prefix}/contact`)).toHaveLength(0);
    expect(hrefs).toContain(`${prefix}/ecosystem/agri-trade/products`);
    expect(hrefs).toContain('/zh-cn/cassava-chips');
    expect(hrefs.filter(href => /^\/(vi\/tin-tuc|blog)\//.test(href ?? ''))).toHaveLength(3);
    // No Chinese characters until HMV's Chinese-speaking team has reviewed the proposed sentence.
    expect(main).not.toMatch(/[㐀-鿿]/);
  });

  test(`${p.path}: the hero and the closing open a sourcing request on the Trade Desk; nothing is sent`, async ({ page }) => {
    const inquiries = [];
    // The site's own endpoints: the footer's map has an /api/ in its address too.
    page.on('request', r => { if (new URL(r.url()).pathname.startsWith('/api/')) inquiries.push(r.url()); });
    await page.goto(p.path, { waitUntil: 'networkidle' });
    const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
    for (const place of ['section[aria-labelledby="page-title"]', '[data-final-cta]']) {
      await page.locator(place).getByRole('button', { name: p.request }).click();
      await expect(desk.getByLabel(p.description)).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(desk).toBeHidden();
    }
    const events = await page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
    expect(events.filter(e => e.event === 'trade_desk_open').map(e => e.source)).toEqual(['sourcing_hero', 'sourcing_final']);
    expect(inquiries).toEqual([]);
  });

  test(`${p.path}: the in-page link reaches the steps: who does what, a table on a wide screen and labelled parts on a phone`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(p.path, { waitUntil: 'networkidle' });
    await page.getByRole('link', { name: p.steps }).click();
    await expect(page.locator('#process h2')).toBeInViewport();
    const table = page.locator('#process [role="table"]');
    await expect(table.getByRole('columnheader')).toHaveCount(4);
    const cells = await table.locator('[role="row"]').nth(1).locator('[role="cell"]').evaluateAll(all => all.map(cell => Math.round(cell.getBoundingClientRect().top)));
    expect(cells).toHaveLength(3);
    expect(new Set(cells).size).toBe(1);
    await page.setViewportSize({ width: 375, height: 800 });
    const first = table.locator('[role="row"]').nth(1).locator('[role="cell"]').first();
    await expect(first.locator('span')).toBeVisible();
  });

  test(`${p.path}: no horizontal scroll from 320 px`, async ({ page }) => {
    for (const width of [320, 375, 768, 1023, 1024, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}
