// @ts-check
import { test, expect } from '../support/e2e.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { abs, head, tags } from './html.js';
import { commercialIntelligenceArticles } from '../../src/data/articles/commercialIntelligenceArticles.js';

/**
 * Commercial Intelligence (PR #49, picture and quotation guide revised in PR #50): the two guides' four canonical URLs.
 * Server HTML and SEO (200, one h1, title, description, self canonical, reciprocal hreflang with x-default, Article data
 * with the guide's own picture, visible sources, crawlable localized links), the wrong-language slugs, the sitemap,
 * discovery from HMV Insights and the catalogue, the owner's editorial illustration shown whole with its caption, the
 * call to action (the agricultural lane of the Contact page), the hypothetical comparison table and the phone layout. No
 * request reaches an inquiry endpoint: the call to action only navigates.
 */
const GUIDES = commercialIntelligenceArticles.map(a => ({
  id: a.id, iso: a.iso,
  en: { path: `/blog/${a.slug.en}`, title: a.title.en, description: a.description.en, cta: a.ctaButton.en, alt: a.alt.en },
  vi: { path: `/vi/tin-tuc/${a.slug.vi}`, title: a.title.vi, description: a.description.vi, cta: a.ctaButton.vi, alt: a.alt.vi },
}));
const ARTWORK = { 'supplier-quotation-guide': /hmv-supplier-quotation-comparison/, 'supply-agreement-guide': /hmv-long-term-supply-agreement/ };
const CAPTION = {
  en: "AI-generated editorial illustration, not documentary evidence of HMV Global's operational assets or activities.",
  vi: 'Hình minh họa do AI tạo, không phải tư liệu xác thực về tài sản hoặc hoạt động vận hành của HMV Global.',
};
const PAGES = GUIDES.flatMap(g => [{ ...g, lang: 'en', ...g.en }, { ...g, lang: 'vi', ...g.vi }]);
const ALTERNATES = g => ({ en: abs(g.en.path), vi: abs(g.vi.path), 'x-default': abs(g.en.path) });

for (const p of PAGES) {
  test(`${p.path}: 200, one h1, title, description, self canonical, reciprocal hreflang, Article data, visible sources`, async ({ request }) => {
    const res = await request.get(p.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.lang, h.title, h.h1, h.description, h.canonical]).toEqual([p.lang, `${p.title} | HMV Global`, p.title, p.description, abs(p.path)]);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    expect(h.hreflang).toEqual(ALTERNATES(p));
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(h.jsonLd).toMatchObject({
      '@type': 'Article', headline: p.title, datePublished: p.iso, inLanguage: p.lang,
      author: { '@type': 'Organization', name: 'HMV GLOBAL CO., LTD' }, publisher: { '@type': 'Organization' },
      // The guide's own picture, an absolute URL on the site.
      image: expect.stringMatching(new RegExp(`^https://www\\.hmv-global\\.com/.*${ARTWORK[p.id].source}`)),
    });
    // The revised quotation guide records its modification (the day it was published and revised, so the same date as its
    // publication); the other guide was not revised and has none: no date is invented.
    expect(h.jsonLd.dateModified).toBe(p.id === 'supplier-quotation-guide' ? '2026-12-03' : undefined);
    // The picture is in the server HTML with the localized alt text.
    expect(tags(html, 'img').some(img => img.alt === p.alt), 'the illustration and its alt text').toBe(true);
    expect(html).not.toContain('FAQPage');
    // The article text is server-rendered, with its sources as ordinary links and no legal-convention reference.
    const hrefs = tags(html, 'a').map(a => a.href);
    expect(hrefs).toContain('https://www.trade.gov/methods-payment');
    expect(hrefs.filter(href => /uncitral|treaties\.un\.org/.test(href ?? ''))).toEqual([]);
    // Internal links to articles, products and Trade Solutions are in the page's language.
    for (const href of hrefs.filter(href => /^\/(vi\/)?(blog|tin-tuc|products|san-pham|trade-solutions)\b/.test(href ?? ''))) {
      expect(href.startsWith('/vi/'), href).toBe(p.lang === 'vi');
    }
    expect(hrefs).toContain(p.lang === 'vi' ? '/vi/trade-solutions' : '/trade-solutions');
  });
}

test('the other language\'s slug answers with a 308 to this language\'s URL', async ({ request }) => {
  for (const g of GUIDES) {
    const toVi = await request.get(`/vi/tin-tuc/${g.en.path.split('/').pop()}`, { maxRedirects: 0 });
    expect([toVi.status(), new URL(toVi.headers().location, 'http://x').pathname]).toEqual([308, g.vi.path]);
    const toEn = await request.get(`/blog/${g.vi.path.split('/').pop()}`, { maxRedirects: 0 });
    expect([toEn.status(), new URL(toEn.headers().location, 'http://x').pathname]).toEqual([308, g.en.path]);
  }
});

test('sitemap: the four URLs, each with the EN/VI/x-default alternates', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const g of GUIDES) {
    for (const path of [g.en.path, g.vi.path]) {
      const entry = xml.match(new RegExp(`<url><loc>${abs(path)}</loc>.*?</url>`))?.[0] ?? '';
      for (const [lang, href] of Object.entries(ALTERNATES(g))) expect(entry, path).toContain(`hreflang="${lang}" href="${href}"`);
    }
  }
});

test('HMV Insights and the spices and cashew group of the catalogue link both guides by their own language\'s slug', async ({ request }) => {
  for (const [lang, listing, hub] of [['en', '/insights', '/products/spices-cashew-nuts'], ['vi', '/vi/insights', '/vi/san-pham/gia-vi-hat-dieu']]) {
    for (const page of [listing, hub]) {
      const hrefs = tags(await (await request.get(page)).text(), 'a').map(a => a.href);
      for (const g of GUIDES) expect(hrefs, `${page} → ${g[lang].path}`).toContain(g[lang].path);
    }
  }
});

for (const p of PAGES) {
  test(`${p.path}: the editorial illustration whole at 4:3 with its AI caption, and the call to action opens the agricultural Contact lane`, async ({ page }) => {
    await page.goto(p.path);
    // The owner's artwork (logo and title in the picture): contained, never cropped to the photographs' wide frame, captioned as AI-generated.
    const img = page.locator('figure.article-hero--artwork img');
    await expect(img).toBeVisible();
    await expect(img).toHaveAttribute('alt', p.alt);
    await expect.poll(() => img.evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
    const fit = await img.evaluate(el => ({ fit: getComputedStyle(el).objectFit, ratio: el.clientWidth / el.clientHeight, natural: el.naturalWidth / el.naturalHeight }));
    expect(fit.fit).toBe('contain');
    expect(Math.abs(fit.ratio - 4 / 3)).toBeLessThan(0.02);
    expect(Math.abs(fit.ratio - fit.natural)).toBeLessThan(0.02);
    await expect(page.locator('figure.article-hero--artwork figcaption')).toHaveText(CAPTION[p.lang]);
    await expect(page.locator('figure.article-hero--artwork .article-cover')).toHaveCount(0);
    const cta = page.locator('.article-cta');
    const link = cta.getByRole('link', { name: p.cta });
    await expect(link).toHaveAttribute('href', p.lang === 'vi' ? '/vi/contact' : '/contact');
    await expect(cta.getByRole('button')).toHaveCount(0);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${p.lang === 'vi' ? '/vi' : ''}/contact$`));
    await expect(page.getByRole('radio', { name: p.lang === 'vi' ? /Mua nông sản/ : /Agricultural products/ })).toBeChecked();
  });

  test(`${p.path}: no horizontal scroll from 320 px`, async ({ page }) => {
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}

// The owner's editorial illustrations: shown whole (4:3, logo and title kept) with the AI caption, on both logistics guides
// and the FOB/CIF guide.
test('the editorial illustrations are shown whole with their caption', async ({ page }) => {
  for (const [path, caption] of [
    ['/blog/fob-vs-cif-buyer-guide', "AI-generated editorial illustration, not documentary evidence of HMV Global's operational assets or activities."],
    ['/vi/tin-tuc/hang-ve-cang-chua-lay-duoc', 'Hình minh họa do AI tạo, không phải tư liệu xác thực về tài sản hoặc hoạt động vận hành của HMV Global.'],
  ]) {
    await page.goto(path);
    const img = page.locator('figure.article-hero--artwork img');
    await expect(img).toBeVisible();
    const fit = await img.evaluate(el => ({ fit: getComputedStyle(el).objectFit, ratio: el.clientWidth / el.clientHeight, natural: el.naturalWidth / el.naturalHeight }));
    expect(fit.fit).toBe('contain');
    expect(Math.abs(fit.ratio - fit.natural)).toBeLessThan(0.02);
    await expect(page.locator('figure.article-hero--artwork figcaption')).toHaveText(caption);
  }
});

// The revised quotation guide (PR #50): the hypothetical comparison as a real table, readable at every width, with no Markdown
// symbol left in the article.
const QUOTATION_PAGES = PAGES.filter(p => p.id === 'supplier-quotation-guide');
for (const p of QUOTATION_PAGES) {
  test(`${p.path}: the comparison table is semantic, hypothetical, excludes what it says and fits every width without scrolling`, async ({ page }) => {
    for (const width of [320, 375, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      const table = page.locator('.article-body table');
      await expect(table).toHaveCount(1);
      await expect(table.locator('caption')).toBeVisible();
      await expect(table.locator('thead th[scope="col"]')).toHaveCount(3);
      await expect(table.locator('tbody th[scope="row"]')).toHaveCount(5);
      await expect(table.locator('tfoot td')).toHaveText(['262', '260']);
      await expect(table.locator('xpath=ancestor::figure//figcaption')).toContainText(p.lang === 'vi' ? 'Chưa gồm thuế, vận tải sau cảng' : 'Taxes, post-port transport and unlisted costs are excluded');
      // Nothing scrolls: the table is inside the viewport and neither it nor its figure is a scroll region.
      const fit = await table.evaluate(el => { const r = el.getBoundingClientRect(); const f = el.closest('figure'); return { left: r.left, right: r.right, scroll: f.scrollWidth - f.clientWidth, overflow: getComputedStyle(f).overflowX, page: document.documentElement.scrollWidth }; });
      expect(fit.left, `${width}px`).toBeGreaterThanOrEqual(0);
      expect(fit.right, `${width}px`).toBeLessThanOrEqual(width + 0.5);
      expect(fit.scroll, `${width}px`).toBeLessThanOrEqual(1);
      expect(fit.page, `${width}px`).toBeLessThanOrEqual(width);
      // The figures are right-aligned and one per line ("A — FOB", "Đã gồm" never split).
      const cells = await table.locator('tbody td').evaluateAll(tds => tds.map(td => {
        const range = document.createRange();
        range.selectNodeContents(td);
        return { align: getComputedStyle(td).textAlign, lines: new Set([...range.getClientRects()].map(r => Math.round(r.top))).size };
      }));
      for (const cell of cells) expect(cell.align).toBe('right');
      expect(Math.max(...cells.map(cell => cell.lines)), `${width}px: a figure on one line`).toBe(1);
    }
  });

  test(`${p.path}: ten points and ten questions, in three groups; no Markdown symbol or embed marker reaches the reader`, async ({ page }) => {
    await page.goto(p.path);
    const body = page.locator('.article-body');
    // The three groups of points are the text's h3; the checklist card has its own h3 inside its own region.
    await expect(body.locator(':scope > h3')).toHaveCount(3);
    await expect(body.locator('blockquote')).toHaveCount(10);
    await expect(body.locator('blockquote em')).toHaveCount(10);
    await expect(body.locator('p > strong:first-child').filter({ hasText: /^\d+\./ })).toHaveCount(10);
    expect(await page.locator('h1').count()).toBe(1);
    const text = await body.innerText();
    expect(text).not.toMatch(/\*\*|\]\(|::[a-z-]+|^#{2,3} |^> /m);
    // A question to ask a supplier sits right under its point.
    const gaps = await body.locator('blockquote').evaluateAll(quotes => quotes.map(q => q.getBoundingClientRect().top - q.previousElementSibling.getBoundingClientRect().bottom));
    for (const gap of gaps) expect(gap).toBeLessThan(24);
  });
}

// The supplier quotation checklist (PR #50): a free Excel download on the guide, the same file in both languages. The card's
// words are the owner's, pinned here as they were approved; the workbook is the file the owner inspected (SHA-256), served as it
// is from this site's own `public/resources/`, with no form, no account and no request to an inquiry or any other API.
const WORKBOOK = {
  href: '/resources/hmv-supplier-quotation-checklist.xlsx',
  fileName: 'hmv-supplier-quotation-checklist.xlsx',
  type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  sha256: '9caa001c9c0198ada173ea41af854c7cd9e2b8327b20f528785317c886fb1213',
  bytes: 9294,
};
const CARD = {
  en: {
    eyebrow: 'HMV INSIGHTS / BUYER RESOURCES',
    title: 'Agricultural Supplier Quotation Checklist',
    description: 'Compare supplier quotations beyond price. Review specifications, commercial terms, quality requirements and supply reliability.',
    button: 'Download free checklist',
    note: 'Free resource · No registration required',
  },
  vi: {
    eyebrow: 'HMV INSIGHTS / TÀI NGUYÊN CHO NGƯỜI MUA',
    title: 'Checklist so sánh báo giá nhà cung cấp nông sản',
    description: 'Đánh giá báo giá không chỉ dựa trên đơn giá, mà còn dựa trên quy cách, chất lượng, điều khoản thương mại và khả năng cung ứng.',
    button: 'Tải checklist miễn phí',
    note: 'Tài nguyên miễn phí · Không cần đăng ký',
  },
};
const CARD_SELECTOR = '.article-body > aside[aria-labelledby="resource-title"]';
const sha256 = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
const repoWorkbook = fs.readFileSync(path.resolve(import.meta.dirname, '../../public', WORKBOOK.href.slice(1)));

test('the workbook is served as the approved file: 200, the spreadsheet content type, the same bytes, and nothing else in its folder', async ({ request }) => {
  expect([sha256(repoWorkbook), repoWorkbook.length]).toEqual([WORKBOOK.sha256, WORKBOOK.bytes]);
  const res = await request.get(WORKBOOK.href, { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type']).toBe(WORKBOOK.type);
  const body = await res.body();
  expect([sha256(body), body.length]).toEqual([WORKBOOK.sha256, WORKBOOK.bytes]);
  expect(body.subarray(0, 4).toString('hex'), 'a zip container').toBe('504b0304');
  // Only this file is public in its folder: no listing, and no sibling workbook by another name or letter case.
  for (const url of ['/resources', '/resources/HMV-Supplier-Quotation-Checklist.xlsx', '/resources/hmv-supplier-quotation-checklist.xls', '/resources/other.xlsx']) {
    const other = await request.get(url, { maxRedirects: 0, failOnStatusCodeError: false });
    expect(other.status(), url).toBeGreaterThanOrEqual(400);
    expect(sha256(await other.body()), url).not.toBe(WORKBOOK.sha256);
  }
});

for (const p of QUOTATION_PAGES) {
  const copy = CARD[p.lang];
  test(`${p.path}: the checklist card, in the owner's words, after the signs section and before the call to action`, async ({ page }) => {
    await page.goto(p.path);
    const card = page.locator(CARD_SELECTOR);
    await expect(card).toHaveCount(1);
    await expect(card).toBeVisible();
    expect(await card.evaluate(el => el.innerText.split('\n').map(line => line.trim()).filter(Boolean))).toEqual([copy.eyebrow, copy.title, copy.description, copy.button, copy.note]);
    await expect(card.getByRole('heading', { level: 3 })).toHaveText(copy.title);
    const link = card.getByRole('link', { name: copy.button });
    await expect(link).toHaveCount(1);
    await expect(link).toHaveAttribute('href', WORKBOOK.href);
    await expect(link).toHaveAttribute('download', WORKBOOK.fileName);
    await expect(link).toHaveAttribute('type', WORKBOOK.type);
    expect(await link.getAttribute('target')).toBeNull();
    // No form, no field, no script of its own: a plain link.
    await expect(card.locator('form, input, select, textarea, button, iframe')).toHaveCount(0);
    // In the editorial text, under its own heading and before the closing section and the call to action.
    const order = await page.evaluate(selector => {
      const body = document.querySelector('.article-body');
      const kids = [...body.children];
      const h2 = kids.filter(el => el.tagName === 'H2');
      return { before: kids.indexOf(h2.at(-3)), card: kids.indexOf(body.querySelector(selector)), after: kids.indexOf(h2.at(-2)), cta: kids.indexOf(body.querySelector('.article-cta')), last: kids.length - 1 };
    }, CARD_SELECTOR);
    expect(order.before).toBeLessThan(order.card);
    expect(order.card).toBeLessThan(order.after);
    expect(order.after).toBeLessThan(order.cta);
    expect(order.cta).toBe(order.last);
    // The approved call to action and its Contact lane are untouched.
    await expect(page.locator('.article-cta').getByRole('link', { name: p.cta })).toHaveAttribute('href', p.lang === 'vi' ? '/vi/contact' : '/contact');
  });

  test(`${p.path}: the card fits every width from 320 px and its button is a touch target`, async ({ page }) => {
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.path);
      const card = page.locator(CARD_SELECTOR);
      await card.scrollIntoViewIfNeeded();
      const fit = await card.evaluate(el => {
        const box = el.getBoundingClientRect();
        const link = el.querySelector('a').getBoundingClientRect();
        const clipped = [...el.querySelectorAll('*')].filter(child => child.scrollWidth > child.clientWidth + 1 && getComputedStyle(child).display !== 'inline').map(child => child.tagName);
        return { left: box.left, right: box.right, linkLeft: link.left, linkRight: link.right, linkHeight: link.height, clipped, page: document.documentElement.scrollWidth };
      });
      expect(fit.left, `${width}px`).toBeGreaterThanOrEqual(0);
      expect(fit.right, `${width}px`).toBeLessThanOrEqual(width);
      expect(fit.linkLeft, `${width}px`).toBeGreaterThanOrEqual(fit.left);
      expect(fit.linkRight, `${width}px`).toBeLessThanOrEqual(fit.right);
      expect(fit.linkHeight, `${width}px`).toBeGreaterThanOrEqual(44);
      expect(fit.clipped, `${width}px: nothing clipped or scrolling inside the card`).toEqual([]);
      expect(fit.page, `${width}px`).toBeLessThanOrEqual(width);
    }
  });

  test(`${p.path}: the link downloads the approved workbook under its own name, without any API request`, async ({ page, baseURL }) => {
    const apiCalls = [];
    // This site's own /api/ routes (the inquiries); another origin, such as the footer's map, is not the card's business.
    page.on('request', request => {
      const { origin, pathname } = new URL(request.url());
      if (origin === new URL(baseURL).origin && pathname.startsWith('/api/')) apiCalls.push(pathname);
    });
    await page.goto(p.path);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator(CARD_SELECTOR).getByRole('link', { name: copy.button }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(WORKBOOK.fileName);
    expect(await download.failure()).toBeNull();
    const saved = fs.readFileSync(await download.path());
    expect([sha256(saved), saved.length]).toEqual([WORKBOOK.sha256, WORKBOOK.bytes]);
    expect(apiCalls).toEqual([]);
    // The page stayed where it was: a download, not a navigation.
    expect(new URL(page.url()).pathname).toBe(p.path);
  });
}

test('both languages offer the very same file', async ({ page }) => {
  const hrefs = [];
  for (const p of QUOTATION_PAGES) {
    await page.goto(p.path);
    hrefs.push(await page.locator(`${CARD_SELECTOR} a`).getAttribute('href'));
  }
  expect(hrefs).toEqual([WORKBOOK.href, WORKBOOK.href]);
});

test('no other article page carries the download card', async ({ request }) => {
  for (const g of GUIDES.filter(guide => guide.id !== 'supplier-quotation-guide')) {
    for (const path of [g.en.path, g.vi.path]) expect(await (await request.get(path)).text(), path).not.toContain('resource-title');
  }
});
