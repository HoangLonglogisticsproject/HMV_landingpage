// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';

/**
 * Trade Solutions (PR #49): the server HTML and its SEO, the calls to action into the existing Contact lanes (no new
 * form, no inquiry request), the in-page link to the steps, the Chinese procurement page, and the layout from 320 px.
 */
const PAGES = [
  { lang: 'en', path: '/trade-solutions', h1: 'From sourcing to trade execution.', title: 'Agricultural Trade Solutions: From Sourcing to Trade Execution', primary: 'Discuss Your Supply Requirements', logistics: 'Discuss a Logistics Requirement', agriRadio: /Agricultural Sourcing/, logisticsRadio: /Logistics Solutions/ },
  { lang: 'vi', path: '/vi/trade-solutions', h1: 'Từ nguồn cung đến thực hiện giao dịch.', title: 'Giải pháp thương mại nông sản: từ nguồn cung đến giao dịch', primary: 'Trao đổi nhu cầu cung ứng', logistics: 'Trao đổi nhu cầu logistics', agriRadio: /Thu mua nông sản/, logisticsRadio: /Giải pháp Logistics/ },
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
    for (const id of ['capabilities', 'who-we-work-with', 'how-we-organise']) expect(html).toContain(`id="${id}"`);
    // The page's own calls to action, in <main> (the site footer has its own Contact link).
    const hrefs = tags(html.slice(html.indexOf('<main'), html.indexOf('</main>')), 'a').map(a => a.href);
    const prefix = p.lang === 'vi' ? '/vi' : '';
    expect(hrefs.filter(href => href === `${prefix}/contact`)).toHaveLength(2);
    expect(hrefs).toContain(`${prefix}/contact?service=logistics`);
    expect(hrefs).toContain('/zh-cn/cassava-chips');
    // No Chinese characters until HMV's Chinese-speaking team has reviewed the proposed sentence.
    expect(html.slice(html.indexOf('<main'), html.indexOf('</main>'))).not.toMatch(/[㐀-鿿]/);
  });

  test(`${p.path}: the calls to action open the agricultural and logistics lanes of the Contact page`, async ({ page }) => {
    const inquiries = [];
    page.on('request', r => { if (/\/api\/(inquiry|logistics-inquiry|route-assessment)/.test(r.url())) inquiries.push(r.url()); });
    await page.goto(p.path);
    await page.locator('section').first().getByRole('link', { name: p.primary }).click();
    await expect(page).toHaveURL(new RegExp(`${p.lang === 'vi' ? '/vi' : ''}/contact$`));
    await expect(page.getByRole('radio', { name: p.agriRadio })).toBeChecked();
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
