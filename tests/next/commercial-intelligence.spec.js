// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';
import { commercialIntelligenceArticles } from '../../src/data/commercialIntelligenceArticles.js';

/**
 * Commercial Intelligence (PR #49, picture and quotation guide revised in PR #50): the two guides' four canonical URLs.
 * Server HTML and SEO (200, one h1, title, description, self canonical, reciprocal hreflang with x-default, Article data
 * with the guide's own picture, visible sources, crawlable localized links), the wrong-language slugs, the sitemap,
 * discovery from HMV Insights and the Logistics hub, the owner's editorial illustration shown whole with its caption, the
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

test('HMV Insights and the Logistics hub link both guides by their own language\'s slug', async ({ request }) => {
  for (const [lang, listing, hub] of [['en', '/insights', '/logistics'], ['vi', '/vi/insights', '/vi/logistics']]) {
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
    await expect(page.getByRole('radio', { name: p.lang === 'vi' ? /Thu mua nông sản/ : /Agricultural Sourcing/ })).toBeChecked();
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
    await expect(body.locator('h3')).toHaveCount(3);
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
