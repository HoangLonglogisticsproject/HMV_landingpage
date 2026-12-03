// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';

/**
 * Trade & Logistics Intelligence (sprint 01): the three guides' six canonical URLs. Server HTML and SEO (200, one h1, title,
 * description, self canonical, reciprocal hreflang with x-default, Article data, visible sources, crawlable links), the
 * wrong-language slugs, the sitemap, discovery from HMV Insights and the Logistics hub, the calls to action (the logistics
 * lane of the Contact page, the Trade Desk for FOB/CIF) and the phone layout. No request reaches an inquiry endpoint.
 */
const GUIDES = [
  {
    id: 'port-release-guide', lane: 'logistics',
    en: { path: '/blog/cargo-arrived-at-port-not-released', title: 'Cargo Arrived at Port but Cannot Be Collected: What Should Importers Check?', description: 'Understand the difference between vessel arrival, customs clearance and cargo release. A practical checklist for importers planning port collection.', cta: 'Request Shipment Assessment', source: 'Vietnam National Trade Repository (VNTR), Ministry of Industry and Trade', own: 'https://vntr.moit.gov.vn/procedures/detail/3' },
    vi: { path: '/vi/tin-tuc/hang-ve-cang-chua-lay-duoc', title: 'Hàng về cảng nhưng chưa lấy được: Doanh nghiệp cần kiểm tra những gì?', description: 'Phân biệt hàng cập cảng, thông quan và đủ điều kiện nhận hàng. Checklist giúp doanh nghiệp xác định vướng mắc trước khi điều xe.', cta: 'Gửi yêu cầu đánh giá vận chuyển', source: 'Vietnam National Trade Repository (VNTR), Bộ Công Thương', own: 'https://vntr.moit.gov.vn/vi/procedures/detail/3' },
  },
  {
    id: 'dem-det-storage-guide', lane: 'logistics',
    en: { path: '/blog/demurrage-detention-storage-charges', title: 'Demurrage, Detention and Storage Charges: What Is the Difference?', description: 'Compare container demurrage, detention and terminal storage, with a hypothetical cost example and a checklist for reviewing free time.', cta: 'Request Shipment Assessment', source: 'Maersk — Vietnam imports, Demurrage and Detention' },
    vi: { path: '/vi/tin-tuc/phi-dem-det-storage', title: 'Phí DEM, DET và Storage là gì? Phân biệt và dự trù chi phí container', description: 'Phân biệt phí lưu container tại cảng, ngoài cảng và phí lưu bãi; ví dụ tính chi phí giả định và checklist kiểm tra free time.', cta: 'Gửi yêu cầu đánh giá vận chuyển', source: 'Maersk — Vietnam imports, Demurrage and Detention' },
  },
  {
    id: 'fob-cif-buyer-guide', lane: 'agriculture',
    en: { path: '/blog/fob-vs-cif-buyer-guide', title: 'FOB vs CIF in B2B Trade: Comparing Costs, Risk and Procurement Offers', description: 'Learn how FOB and CIF allocate freight, insurance and risk under Incoterms 2020. Compare offers on a consistent basis before negotiating.', cta: 'Discuss Your Sourcing Requirements', source: 'ICC — Incoterms 2020 Q&A', own: 'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/' },
    vi: { path: '/vi/tin-tuc/fob-va-cif-khac-nhau-the-nao', title: 'FOB và CIF khác nhau thế nào? Cách so sánh báo giá trong thương mại B2B', description: 'Phân biệt FOB và CIF theo Incoterms 2020, trách nhiệm cước và bảo hiểm, thời điểm chuyển giao rủi ro và cách so sánh báo giá B2B.', cta: 'Trao đổi nhu cầu thu mua', source: 'ICC — Incoterms 2020 Q&A', own: 'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/' },
  },
];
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
      '@type': 'Article', headline: p.title, datePublished: '2026-12-02', inLanguage: p.lang,
      author: { '@type': 'Organization', name: 'HMV GLOBAL CO., LTD' }, publisher: { '@type': 'Organization' },
    });
    expect(html).not.toContain('FAQPage');
    // The article text is in the server HTML, with its sources as ordinary links.
    const body = html.slice(html.indexOf('article-body')).replaceAll('&amp;', '&');
    expect(body).toContain(p.source);
    const hrefs = tags(html, 'a').map(a => a.href);
    expect(hrefs.filter(href => href?.startsWith('https://') && !href.includes('hmv-global.com')).length).toBeGreaterThanOrEqual(2);
    // The references the final editorial review accepted: the page's own authoritative one, and none of the retired ones.
    if (p.own) expect(hrefs).toContain(p.own);
    expect(hrefs.filter(href => /vietnamtradeportal|csdl\.logistics/.test(href ?? ''))).toEqual([]);
    // The guides link each other and the products in the page's language, never the other one's.
    for (const href of hrefs.filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''))) expect(href.startsWith('/vi/'), href).toBe(p.lang === 'vi');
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

test('sitemap: the six URLs, each with the EN/VI/x-default alternates', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const g of GUIDES) {
    for (const path of [g.en.path, g.vi.path]) {
      const entry = xml.match(new RegExp(`<url><loc>${abs(path)}</loc>.*?</url>`))?.[0] ?? '';
      for (const [lang, href] of Object.entries(ALTERNATES(g))) expect(entry, path).toContain(`hreflang="${lang}" href="${href}"`);
    }
  }
});

// Discovery by ordinary links: HMV Insights lists every guide, the Logistics hub the three guides, in the page's language.
test('HMV Insights and the Logistics hub link the guides by their own language\'s slug', async ({ request }) => {
  for (const [lang, listing, hub] of [['en', '/insights', '/logistics'], ['vi', '/vi/insights', '/vi/logistics']]) {
    for (const page of [listing, hub]) {
      const hrefs = tags(await (await request.get(page)).text(), 'a').map(a => a.href);
      for (const g of GUIDES) expect(hrefs, `${page} → ${g[lang].path}`).toContain(g[lang].path);
    }
  }
});

test('the homepage still leads with its agricultural articles', async ({ request }) => {
  for (const [home, lang] of [['/', 'en'], ['/vi', 'vi']]) {
    const html = await (await request.get(home)).text();
    const articleHrefs = tags(html, 'a').map(a => a.href).filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''));
    expect(articleHrefs).toHaveLength(3);
    for (const g of GUIDES) expect(articleHrefs).not.toContain(g[lang].path);
  }
});

for (const p of PAGES) {
  test(`${p.path}: the call to action`, async ({ page }) => {
    await page.goto(p.path);
    const cta = page.locator('.article-cta');
    if (p.lane === 'logistics') {
      const link = cta.getByRole('link', { name: p.cta });
      await expect(link).toHaveAttribute('href', `${p.lang === 'vi' ? '/vi' : ''}/contact?service=logistics`);
      await expect(cta.getByRole('button')).toHaveCount(0);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${p.lang === 'vi' ? '/vi' : ''}/contact\\?service=logistics`));
      await expect(page.getByRole('radio', { name: p.lang === 'vi' ? /Giải pháp Logistics/ : /Logistics Solutions/ })).toBeChecked();
    } else {
      // FOB/CIF: the Contact page's default lane (no service, no product), never the Trade Desk.
      const link = cta.getByRole('link', { name: p.cta });
      await expect(link).toHaveAttribute('href', p.lang === 'vi' ? '/vi/contact' : '/contact');
      await expect(cta.getByRole('button')).toHaveCount(0);
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${p.lang === 'vi' ? '/vi' : ''}/contact$`));
      await expect(page.getByRole('radio', { name: p.lang === 'vi' ? /Thu mua nông sản/ : /Agricultural Sourcing/ })).toBeChecked();
    }
  });

  test(`${p.path}: no horizontal scroll from 320 px`, async ({ page }) => {
    for (const width of [320, 375, 768]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}

// A buyer who opened a product-specific Trade Desk conversation and closed it, then reads the FOB/CIF guide (client-side
// navigation keeps the desk's state): the guide's call to action still lands on the default agricultural lane, with no
// product, and no desk opens.
test('FOB/CIF: the call to action does not depend on an earlier product-specific Trade Desk conversation', async ({ page }) => {
  await page.goto('/insights');
  const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
  await expect(async () => {
    await page.evaluate(() => window.dispatchEvent(new CustomEvent('open-hmv-trade-desk', { detail: { product: 'passion-fruit', source: 'test' } })));
    await expect(desk).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await page.keyboard.press('Escape');
  await expect(desk).toBeHidden();
  await page.locator('a[href="/blog/fob-vs-cif-buyer-guide"]').click();
  await expect(page).toHaveURL(/\/blog\/fob-vs-cif-buyer-guide$/);
  await page.locator('.article-cta').getByRole('link', { name: 'Discuss Your Sourcing Requirements' }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(page.getByRole('radio', { name: /Agricultural Sourcing/ })).toBeChecked();
  await expect(desk).toBeHidden();
});
