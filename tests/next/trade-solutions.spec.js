// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';

/**
 * Sourcing & International Trade (/trade-solutions, one of the three business lines): the server HTML and its SEO, the
 * calls to action (a sourcing request on the Trade Desk, the catalogue, the logistics lane of the Contact page; no request
 * is sent by opening them), the in-page link to the steps, the Chinese procurement page, and the layout from 320 px.
 */
const PAGES = [
  { lang: 'en', path: '/trade-solutions', h1: 'From sourcing to trade execution.', title: 'Sourcing & International Trade: From Sourcing to Trade Execution', primary: 'Send a sourcing request', description: 'Product description', logistics: 'Send a logistics inquiry', logisticsRadio: /Logistics Solutions/ },
  { lang: 'vi', path: '/vi/trade-solutions', h1: 'Từ nguồn cung đến thực hiện giao dịch.', title: 'Tìm nguồn & Thương mại quốc tế: từ nguồn cung đến giao dịch', primary: 'Gửi yêu cầu tìm nguồn hàng', description: 'Mô tả sản phẩm', logistics: 'Gửi yêu cầu logistics', logisticsRadio: /Giải pháp Logistics/ },
];

for (const p of PAGES) {
  test(`${p.path}: 200, one h1, title, self canonical, reciprocal hreflang, the sections in the server HTML`, async ({ request }) => {
    const res = await request.get(p.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.lang, h.title, h.h1, h.canonical]).toEqual([p.lang, `${p.title} | HMV Global`, p.h1, abs(p.path)]);
    expect(h.description.length).toBeLessThanOrEqual(160);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(h.hreflang).toEqual({ en: abs('/trade-solutions'), vi: abs('/vi/trade-solutions'), 'x-default': abs('/trade-solutions') });
    for (const id of ['capabilities', 'who-we-work-with', 'how-we-organise', 'who-does-what']) expect(html).toContain(`id="${id}"`);
    // The page's own calls to action, in <main> (the site footer has its own Contact link): the sourcing request and the
    // catalogue are Trade Desk buttons, never the catalogue's Contact lane; the logistics inquiry is a link.
    const hrefs = tags(html.slice(html.indexOf('<main'), html.indexOf('</main>')), 'a').map(a => a.href);
    const prefix = p.lang === 'vi' ? '/vi' : '';
    expect(hrefs.filter(href => href === `${prefix}/contact`)).toHaveLength(0);
    expect(hrefs).toContain(`${prefix}/contact?service=logistics`);
    expect(hrefs).toContain('/zh-cn/cassava-chips');
    // No Chinese characters until HMV's Chinese-speaking team has reviewed the proposed sentence.
    expect(html.slice(html.indexOf('<main'), html.indexOf('</main>'))).not.toMatch(/[㐀-鿿]/);
  });

  test(`${p.path}: the hero opens a sourcing request on the Trade Desk; the closing's logistics link opens the logistics lane`, async ({ page }) => {
    const inquiries = [];
    page.on('request', r => { if (/\/api\/(inquiry|logistics-inquiry|route-assessment)/.test(r.url())) inquiries.push(r.url()); });
    await page.goto(p.path);
    // A click before hydration does nothing: retry until the desk opens.
    await expect(async () => {
      await page.locator('section').first().getByRole('button', { name: p.primary }).click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
    await expect(page.getByRole('dialog').getByLabel(p.description)).toBeVisible();
    await page.goto(p.path);
    await page.getByRole('link', { name: p.logistics }).click();
    await expect(page).toHaveURL(/\/contact\?service=logistics$/);
    await expect(page.getByRole('radio', { name: p.logisticsRadio })).toBeChecked();
    expect(inquiries).toEqual([]);
  });

  test(`${p.path}: on a wide screen the five capabilities and the four buyer groups each fill one row`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(p.path);
    for (const [selector, count] of [['#capabilities li', 5], ['#who-we-work-with li', 4]]) {
      const tops = await page.locator(selector).evaluateAll(items => items.map(li => Math.round(li.getBoundingClientRect().top)));
      expect(tops, selector).toHaveLength(count);
      expect(new Set(tops).size, `${selector}: one row`).toBe(1);
    }
  });

  test(`${p.path}: the in-page link reaches the steps; no horizontal scroll from 320 px`, async ({ page }) => {
    await page.goto(p.path);
    await page.locator('a[href="#how-we-organise"]').click();
    await expect(page.locator('#how-we-organise h2')).toBeInViewport();
    for (const width of [320, 375, 768, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}
