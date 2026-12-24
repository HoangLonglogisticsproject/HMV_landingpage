// @ts-check
import { test, expect } from '../support/e2e.js';
import { chinaChipImports } from '../../src/data/cassava/cassavaChinaMarket.js';
import { abs, head, tags } from './html.js';

/**
 * The China dried cassava chips market update in its three editions: the EN/VI pair (a reciprocal hreflang set, like
 * any article) and the Chinese standalone page (one language, its own canonical, no alternates). Server HTML: the one
 * h1, the share table with its text alternative, the original sources, the product-aware Trade Desk with its campaign
 * source, the sitemap. The market module of the three cassava pages: cassava-procurement.spec.js, cassava-china.spec.js.
 */
const EN = '/blog/china-cassava-chip-imports-2026';
const VI = '/vi/tin-tuc/thi-truong-san-lat-trung-quoc-2026';
const ZH = '/zh-cn/cassava-chips/china-import-market-2026';
const EDITIONS = [
  { path: EN, lang: 'en', h1: 'China’s Dried Cassava Chips Imports: Vietnam Emerges as the Leading Supply Source in January–September 2026', names: ['Vietnam', 'Thailand', 'Cambodia'], first: '17.80%', source: 'cassava_market_2026_en', button: 'Discuss Your Dried Cassava Chips Requirements', product: '/products/dried-cassava-chips' },
  { path: VI, lang: 'vi', h1: 'Việt Nam trở thành nguồn cung sắn lát khô lớn nhất của Trung Quốc trong 9 tháng đầu năm 2026', names: ['Việt Nam', 'Thái Lan', 'Campuchia'], first: '17,80%', source: 'cassava_market_2026_vi', button: 'Trao đổi nhu cầu thu mua sắn lát khô', product: '/vi/san-pham/san-lat-kho' },
  { path: ZH, lang: 'zh-CN', h1: '2026年前三季度，越南成为中国木薯干片第一大进口来源', names: ['越南', '泰国', '柬埔寨'], first: '17.80%', source: 'cassava_market_2026_zh', button: '向 HMV 提交采购需求', product: '/zh-cn/cassava-chips' },
];
const dataLayer = page => page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);

const YOY = {
  en: ['+4.1% YoY', '-78.6% YoY', '+370.1% YoY', '-57.3% YoY'],
  vi: ['+4,1% so với cùng kỳ', '-78,6% so với cùng kỳ', '+370,1% so với cùng kỳ', '-57,3% so với cùng kỳ'],
  'zh-CN': ['同比 +4.1%', '同比 -78.6%', '同比 +370.1%', '同比 -57.3%'],
};

for (const { path, lang, h1, names, first, source, button, product } of EDITIONS) {
  const yoy = YOY[lang];
  test(`${path}: one h1, the share table with a caption and scope, every original source, the module's analysis page`, async ({ request }) => {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.lang, h.h1, h.canonical]).toEqual([lang, h1, abs(path)]);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    // The data as a real table, readable without the bars: caption, column and row headers, the printed values.
    const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'));
    expect(table).toMatch(/<caption class="sr-only">[^<]+<\/caption>/);
    expect(table.match(/<th scope="col"/g)).toHaveLength(4);
    // The year-on-year change beneath each volume, as the source prints it.
    for (const change of yoy) expect(table, change).toContain(change);
    expect(names.every(name => table.includes(`>${name}</th>`))).toBe(true);
    expect(table).toContain(`>${first}<`);
    expect(table).toContain(lang === 'vi' ? '924.460' : '924,460');
    // Decorative bars are hidden from assistive technology; the table fits every width, so the article has no scroll region.
    expect(html.slice(html.indexOf('<article'), html.indexOf('</article>'))).not.toMatch(/role="region"|tabindex="0"|overflow-x-auto/);
    expect(table.match(/aria-hidden="true"/g)).toHaveLength(6);
    // Every original source is linked, the table's scope and period beside it.
    for (const { url } of Object.values(chinaChipImports.sources)) expect(html, url).toContain(url);
    expect(html).toContain('HS 07141020');
    expect(html).not.toContain('FAQPage');
    expect(tags(html, 'a').map(a => a.href)).toContain(product);
  });

  test(`${path}: the call to action opens the Trade Desk with dried cassava chips and ${source}`, async ({ page }) => {
    await page.goto(path);
    await page.locator('.article-cta').getByRole('button', { name: button }).click();
    await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible();
    expect(await dataLayer(page)).toContainEqual(expect.objectContaining({ event: 'trade_desk_open', source, product: 'dried-cassava-chips' }));
  });
}

// The request for the detailed test analysis on the four cassava pages: the existing Trade Desk with dried cassava chips
// and its own source. No report is shown and nothing is sent to the visitor.
const QUALITY_REQUESTS = [
  ['/products/dried-cassava-chips', 'Request Product Quality Information'],
  ['/vi/san-pham/san-lat-kho', 'Yêu cầu thông tin chất lượng sản phẩm'],
  ['/zh-cn/cassava-chips', '索取产品质量检测资料'],
  ['/ko/tapioca-chips', '제품 품질 자료 요청'],
];
for (const [path, label] of QUALITY_REQUESTS) {
  test(`${path}: "${label}" opens the Trade Desk with dried cassava chips and cassava_quality_request`, async ({ page }) => {
    await page.goto(path);
    await page.locator('#quality').getByRole('button', { name: label }).click();
    await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible();
    expect(await dataLayer(page)).toContainEqual(expect.objectContaining({ event: 'trade_desk_open', source: 'cassava_quality_request', product: 'dried-cassava-chips' }));
    // Nothing public to open instead: no report image, document or link in the quality section.
    await expect(page.locator('#quality a, #quality img')).toHaveCount(0);
  });
}

test('the EN and VI editions are a reciprocal hreflang pair with an Article; the Chinese page stands alone', async ({ request }) => {
  const [en, vi, zh] = await Promise.all([EN, VI, ZH].map(async path => head(await (await request.get(path)).text())));
  for (const h of [en, vi]) {
    expect(h.hreflang).toEqual({ en: abs(EN), vi: abs(VI), 'x-default': abs(EN) });
    expect(JSON.stringify(h.jsonLd)).toContain('"Article"');
    expect(JSON.stringify(h.jsonLd)).toContain('2026-11-29');
  }
  // Original content in one language: no translation claimed, its own canonical.
  expect(zh.hreflang).toEqual({});
  expect(en.title).not.toMatch(/supplier|nhà cung cấp/i);
});

test('the sitemap lists the three editions, the pair with its alternates', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const path of [EN, VI, ZH]) expect(xml, path).toContain(`<loc>${abs(path)}</loc>`);
  const pair = xml.slice(xml.indexOf(`<loc>${abs(EN)}</loc>`), xml.indexOf('</url>', xml.indexOf(`<loc>${abs(EN)}</loc>`)));
  expect(pair).toContain(`hreflang="vi" href="${abs(VI)}"`);
});
