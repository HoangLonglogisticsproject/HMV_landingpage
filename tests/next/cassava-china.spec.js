// @ts-check
import { test, expect } from '../support/e2e.js';
import { chinaChipImports } from '../../src/data/cassava/cassavaChinaMarket.js';
import { ZH_CASSAVA_GUIDES } from '../../src/i18n/routes.js';
import { abs, head, tags } from './html.js';

/**
 * The page-scoped Simplified Chinese cassava page (/zh-cn/cassava-chips): server HTML, its own header and links, the
 * HMV Trade Desk call to action. Its layout is checked in cassava-china.desktop.spec.js; its hreflang set, sitemap
 * entry, robots and redirects with every URL in next.spec.js. The copy is written out here: these are the exact
 * strings the page must serve.
 */
const PATH = '/zh-cn/cassava-chips';
const get = async request => {
  const res = await request.get(PATH, { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  return res.text();
};
const text = html => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<');

test('server HTML: a zh-CN document with the Chinese title, description, heading and buyer copy, factories first', async ({ request }) => {
  const html = await get(request);
  const h = head(html);
  expect(h.lang).toBe('zh-CN');
  expect(h.title).toBe('越南木薯干片供应商与工厂批量采购方案 | HMV Global');
  expect(h.description).toBe('HMV Global 面向饲料厂、淀粉加工厂和生物乙醇企业供应带皮、自然日晒的越南木薯干片，按目的地、月度采购量和质量要求统筹货源、取样、集货、单证及交付，并提供中文商务沟通。');
  expect(html.match(/<h1\b/g)).toHaveLength(1);
  expect(h.h1).toBe('由 HMV Global 管理的木薯干片批量供应方案');
  expect(h.canonical).toBe(abs(PATH));
  expect(h.og).toMatchObject({ url: abs(PATH), locale: 'zh_CN', title: h.title, description: h.description });
  const body = text(html);
  for (const copy of [
    'HMV GLOBAL · 农产品货源与供应链合作伙伴',
    'HMV Global 面向工业采购客户供应带皮木薯干片，产品采用带皮切片、自然日晒干燥的方式，不采用机械烘干。',
    '依托越南及柬埔寨的区域货源网络，并结合集货与物流协调能力，HMV 根据客户的质量要求、采购数量和交付地点沟通相应的供应方案。',
    '带皮切片 · 自然日晒', 'HMV 供应的木薯干片具体是什么产品？', '它是木薯块根切片，不是木薯皮废料',
    '木薯干片供应格局变化与采购新机遇', '2026年木薯干片市场观察', '为工业采购增加货源选择', '43.39%', '924,460吨', '2026年前三季度',
    '仅统计木薯干片（HS 07141020），为国家层面贸易统计，并非 HMV 数据。', '查看市场分析', '提交木薯干片采购需求',
    '月度批量供应', '按买方要求协调质量', '区域供应网络',
    'HMV GLOBAL 供应网络', 'HMV 供应网络', '您订单的供货量以双方确认的供应方案及合同为准。', '砂和二氧化硅（Sand & silica）',
    '主要应用领域', '生物乙醇生产', '饲料原料', '淀粉加工', '取决于买方的配方设计与原料策略',
    '为什么选择 HMV Global', '多产地组织', '灵活的月度供应', '质量匹配', '出口与交付执行',
    '集货与出运实景',
    '质量参考', '送检样品结果，仅作采购评估参考；实际供货规格以双方确认的供应方案及合同为准。',
    'Intertek 越南 · 2026年10月', '如何理解本次样品结果？',
    '第三方实验室分析', 'Third-party laboratory analysis', '检测机构', 'Intertek 越南', '分析时间', '2026年10月', '分析对象', '送检样品',
    '索取产品质量检测资料', '如需详细检测资料，HMV 可向有意向的采购方提供。',
    'HMV 以货源与供应链合作伙伴的身份协调该网络，并非生产商：不拥有相关设施。',
    '71.1%', '11.55%', '2.99%', '1.86%', '0.45%', '未检出', '0.17 mg/kg', '0.28 mg/kg', '<0.02 mg/kg',
    '供应能力与网络',
    'HMV 的区域供应网络覆盖越南及柬埔寨。具体原产地、规格、可供数量及商务条件均按每个供应方案和批次确认。',
    '合作与采购流程', '提交需求', '匹配货源', '样品与确认', '商务协商', '集货与装运', '交付与跟进',
    '常见问题', '木薯干片适合哪些工业用途？', '采购木薯干片通常关注哪些质量指标？', '木薯干片的淀粉含量如何确认？',
    'HMV 是否支持大批量月度采购？', '可以根据买方规格协调供应吗？', '越南与柬埔寨货源如何选择？',
    '获取木薯干片采购方案', 'HMV Trade Desk 目前为英文界面',
  ]) expect(body, copy).toContain(copy);
  // The hero states the confirmed product and the Vietnam and Cambodia network; the supply-network section follows the buyer value.
  const hero = html.slice(html.indexOf('id="overview"'), html.indexOf('aria-label="本页目录"'));
  expect(hero).toContain('由 HMV Global 管理的木薯干片批量供应方案');
  expect(hero).toContain('带皮切片、自然日晒干燥的方式，不采用机械烘干');
  expect(hero).toContain('依托越南及柬埔寨的区域货源网络');
  expect(body.indexOf('出口与交付执行')).toBeLessThan(body.indexOf('覆盖越南及柬埔寨'));
  // No specification limits beyond the sample results; no network figure or delivery region until evidenced.
  expect(body).not.toMatch(/[≤≥]/);
  expect(body).not.toMatch(/\d[\d,]*\s*(吨|集装箱)\/月|广西|供应网络能力/);
});

test('server HTML: the sections in page order, each a labelled section with one h2; the strip and FAQ answers in it', async ({ request }) => {
  const html = await get(request);
  const sections = tags(html, 'section');
  expect(sections.map(s => s.id)).toEqual(['overview', 'applications', 'why-hmv', 'supply-evidence', 'quality', 'capability', 'market', 'workflow', 'faq', 'guides', 'commercial-support', 'rfq']);
  for (const s of sections) expect(html, s.id).toMatch(new RegExp(`<h[12] id="${s['aria-labelledby']}"`));
  // The strip below the hero: real links to each section, in page order.
  const strip = html.slice(html.indexOf('aria-label="本页目录"'), html.indexOf('id="applications"'));
  expect([...strip.matchAll(/href="#([\w-]+)"/g)].map(m => m[1])).toEqual(['overview', 'applications', 'supply-evidence', 'quality', 'capability', 'workflow', 'faq']);
  // Closed disclosure widgets whose answers are server-rendered, crawlable text.
  expect(html.match(/<details\b/g)).toHaveLength(7);
  expect(html).not.toMatch(/<details[^>]*\bopen\b/);
  expect(text(html)).toContain('本页所示 71.1% 为一份 Intertek 送检样品的结果，并非固定批次规格');
  // No FAQ structured data: FAQ rich results are limited to government and health sites, so it would add markup only.
  expect(html).not.toContain('FAQPage');
});

test('server HTML: quality reference, key results, then the third-party evidence; no report button yet; no certification claim', async ({ request }) => {
  const html = await get(request);
  const quality = html.slice(html.indexOf('<section id="quality"'), html.indexOf('<section id="capability"'));
  const order = ['>质量参考</h2>', '>71.1%<', '<table', '>第三方实验室分析</h3>', '>如何理解本次样品结果？</h4>'].map(s => quality.indexOf(s));
  expect(order.every(at => at > 0)).toBe(true);
  expect(order).toEqual([...order].sort((a, b) => a - b));
  expect(quality).toContain('<aside aria-labelledby="quality-evidence-title"');
  expect(quality).toMatch(/<h3 id="quality-evidence-title"[^>]*>第三方实验室分析<\/h3>/);
  // No public document: nothing to open or download. The one button asks HMV for the detailed analysis (the Trade Desk).
  expect(quality).not.toMatch(/<(a|dialog|img)\b/);
  expect(quality.match(/<button\b/g)).toHaveLength(1);
  expect(quality).toContain('索取产品质量检测资料');
  expect(quality).not.toMatch(/AGRIVIETNAM|\.pdf/);
  // One submitted sample analysed by Intertek: never a certification or guarantee of the product, supplier or shipment.
  expect(text(html)).not.toMatch(/certif|guarant|accredit|认证|认可|担保|保证/i);
});

test('header: the real HMV logo, the section links, and this page in English, Vietnamese, Chinese and Korean', async ({ request }) => {
  const html = await get(request);
  const logo = tags(html, 'img').find(img => img.alt === 'HMV Global');
  expect(decodeURIComponent(logo?.src ?? '')).toMatch(/\/_next\/static\/media\/logohmv\.[\w-]+\.webp/);
  // The site's language menu shows Chinese; its four options are real links in the server HTML, crawlable.
  const trigger = tags(html, 'button').find(b => b.class === 'hmv-lang-trigger');
  expect(trigger?.['aria-label']).toBe('选择语言，当前：简体中文');
  const language = tags(html, 'a').filter(a => a.hreflang && a.lang);
  expect(language.map(a => [a.hreflang, a.lang, a.href, a['aria-current']])).toEqual([
    ['en', 'en', '/products/dried-cassava-chips', undefined],
    ['vi', 'vi', '/vi/san-pham/san-lat-kho', undefined],
    ['zh-CN', 'zh-CN', PATH, 'page'],
    ['ko', 'ko', '/ko/tapioca-chips', undefined],
  ]);
  expect(language.some(a => /nofollow/.test(a.rel ?? ''))).toBe(false);
  for (const [href, label] of [['#overview', '产品概览'], ['#quality', '质量参考'], ['#capability', '供应能力'], ['#workflow', '采购流程']]) {
    expect(html).toContain(`<a href="${href}">${label}</a>`);
  }
  // Not the site navigation and footer, whose links lead to pages without a Chinese version.
  expect(html).not.toContain('id="services-menu"');
  expect(html).not.toContain('data-site-footer');
});

// Its /zh-cn links: this page, and its guides (data/cassava/cassavaChinaGuides.js).
const ZH_URLS = [PATH, ...ZH_CASSAVA_GUIDES.map(slug => `${PATH}/${slug}`)];
// The external links: the market module's original source, and HMV's film on YouTube (the supply-evidence section's
// fallback link), each opened in a new window.
const MOIT_SOURCE = chinaChipImports.sources.moit.url;
const FILM_WATCH = 'https://www.youtube.com/watch?v=oZl03QiNxLE';
test('every link works: section anchors exist on the page, every other link answers 200; no other /zh-cn URL', async ({ request }) => {
  const html = await get(request);
  const hrefs = [...new Set(tags(html, 'a').map(a => a.href))];
  expect(hrefs.length).toBeGreaterThan(5);
  for (const href of hrefs) {
    if (href.startsWith('#')) expect(html, href).toContain(`id="${href.slice(1)}"`);
    else if (href === MOIT_SOURCE || href === FILM_WATCH) continue;
    else {
      expect(href, href).toMatch(/^\/(?!\/)/);
      if (href.startsWith('/zh-cn')) expect(ZH_URLS).toContain(href);
      if (href.startsWith('/ko')) expect(href).toBe('/ko/tapioca-chips');
      expect((await request.get(href, { maxRedirects: 0 })).status(), href).toBe(200);
    }
  }
});

test('the call to action opens the English HMV Trade Desk with dried cassava chips', async ({ page }) => {
  await page.goto(PATH);
  // Two calls to action share the label: the hero's and the closing one's.
  await expect(page.getByRole('button', { name: '向 HMV 提交采购需求' })).toHaveCount(2);
  await page.getByRole('button', { name: '向 HMV 提交采购需求' }).first().click();
  const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
  await expect(desk).toBeVisible();
  await expect(desk).toHaveAttribute('lang', 'en');
  await expect(desk.locator('.desk-summary')).toContainText('Dried cassava chips');
  await expect(desk.getByRole('log')).toHaveText('HMVWhere would you like the goods delivered?');
  const events = await page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
  expect(events).toContainEqual({ event: 'trade_desk_open', source: 'zh_hero', product: 'dried-cassava-chips', locale: 'en' });
});
