// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';
import { commercialIntelligenceArticles } from '../../src/data/commercialIntelligenceArticles.js';

/**
 * Commercial Intelligence (PR #49): the two guides' four canonical URLs. Server HTML and SEO (200, one h1, title,
 * description, self canonical, reciprocal hreflang with x-default, Article data, visible sources, crawlable localized
 * links), the wrong-language slugs, the sitemap, discovery from HMV Insights and the Logistics hub, the editorial cover,
 * the call to action (the agricultural lane of the Contact page) and the phone layout. No request reaches an inquiry
 * endpoint: the call to action only navigates.
 */
const GUIDES = commercialIntelligenceArticles.map(a => ({
  id: a.id, iso: a.iso,
  en: { path: `/blog/${a.slug.en}`, title: a.title.en, description: a.description.en, cta: a.ctaButton.en },
  vi: { path: `/vi/tin-tuc/${a.slug.vi}`, title: a.title.vi, description: a.description.vi, cta: a.ctaButton.vi },
}));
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
    });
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
  test(`${p.path}: the editorial cover, and the call to action opens the agricultural Contact lane`, async ({ page }) => {
    await page.goto(p.path);
    // The cover: an original 4:3 graphic, decorative, with no AI caption (that caption belongs to the owner's illustrations).
    const cover = page.locator('figure.article-hero--artwork .article-cover');
    await expect(cover).toBeVisible();
    const box = await cover.boundingBox();
    expect(Math.abs(box.width / box.height - 4 / 3)).toBeLessThan(0.02);
    await expect(page.locator('figure.article-hero figcaption')).toHaveCount(0);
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
