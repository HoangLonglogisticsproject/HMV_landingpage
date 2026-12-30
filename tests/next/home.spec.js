// @ts-check
import { test, expect } from '../support/e2e.js';
import { tags } from './html.js';

/**
 * The homepage as the parent brand (desktop and phone): its seven areas in the order a new visitor asks, the four brands
 * each leading to its own page, one way to start a partnership, and no form, product or unproven figure of its own; all of
 * it in the server HTML, with no horizontal scroll from 320 to 1920 px. The hero's photograph is in home.desktop.spec.js.
 * The Quick RFQ, which was here, is on HMV Global AgriTrade (agri-trade*.spec.js).
 */
const BRANDS = [
  { name: 'HMV Global AgriTrade', path: '/ecosystem/agri-trade' },
  { name: 'HMV Global Logistics', path: '/logistics' },
  { name: 'HMV Global Sourcing', path: '/trade-solutions' },
  { name: 'HMV Global Commerce Network', path: '/ecosystem/commerce-network' },
];
const LANGS = [
  {
    lang: 'en', path: '/', prefix: '', h1: 'HMV Global An international B2B trade ecosystem', brands: 'Explore our brands',
    headings: ['One ecosystem behind every trade', 'Four specialised brands', 'How HMV connects trade', 'Global network', 'Insights and activities', 'Work with HMV Global'],
    steps: ['Source', 'Suppliers', 'Production', 'Trade', 'Delivery'],
    contact: 'Contact our team',
  },
  {
    lang: 'vi', path: '/vi', prefix: '/vi', h1: 'HMV Global Hệ sinh thái thương\u00a0mại B2B quốc\u00a0tế', brands: 'Khám phá các thương hiệu',
    headings: ['Một hệ sinh thái phía sau mỗi giao dịch', 'Bốn thương hiệu chuyên môn', 'HMV kết nối giao dịch như thế nào', 'Mạng lưới toàn cầu', 'Góc nhìn và hoạt động', 'Hợp tác với HMV Global'],
    steps: ['Nguồn cung', 'Nhà cung cấp', 'Phối hợp sản xuất', 'Thương mại', 'Giao nhận'],
    contact: 'Liên hệ đội ngũ HMV',
  },
];
// What HMV has not got: reviews (the old page once carried placeholders), and the figures and slogans of the design's draft.
const UNPROVEN = /John D\.|Sarah W\.|Marc L\.|Emma K\.|Sample placeholder|Nội dung mẫu|PARTNER COMMUNITY|CỘNG ĐỒNG ĐỐI TÁC|real partner reviews|\b50\+|\b100\+|24\/7|Connecting Markets|Powering Trade|Trade Smarter|Deliver More/;

for (const l of LANGS) {
  test(`${l.path}: the seven areas in order, one h1, unique ids, no form, no product page, no unproven claim`, async ({ page }) => {
    await page.goto(l.path);
    await expect(page.locator('h1')).toHaveCount(1);
    expect(await page.locator('h1').evaluate(el => el.textContent)).toBe(l.h1);
    await expect(page.locator('main h2')).toHaveText(l.headings);
    const tops = await page.evaluate(() => ['[aria-labelledby="page-title"]', '#ecosystem', '#services', '#process', '#network', '#insights', '[data-final-cta]']
      .map(selector => /** @type {HTMLElement} */ (document.querySelector(selector)).getBoundingClientRect().top));
    expect(tops).toEqual([...tops].sort((a, b) => a - b));
    const duplicates = await page.evaluate(() => {
      const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
      return ids.filter((id, i) => ids.indexOf(id) !== i);
    });
    expect(duplicates).toEqual([]);
    // The products and the quotation form belong to HMV Global AgriTrade: the parent brand's page neither names nor asks for one.
    await expect(page.locator('main form')).toHaveCount(0);
    await expect(page.locator('main a[href*="/products/"], main a[href*="/san-pham/"]')).toHaveCount(0);
    await expect(page.locator('main blockquote')).toHaveCount(0);
    expect(await page.locator('main').innerText()).not.toMatch(UNPROVEN);
  });

  test(`${l.path}: the hero leads to the four brands, each card to its landing page, the closing call to the Contact page`, async ({ page }) => {
    await page.goto(l.path);
    await page.locator('main').getByRole('link', { name: l.brands }).click();
    await expect(page.locator('#services h2')).toBeInViewport();
    const cards = page.locator('#services li[data-brand]');
    await expect(cards).toHaveCount(4);
    for (const [i, { name, path }] of BRANDS.entries()) {
      await expect(cards.nth(i)).toContainText(name);
      await expect(cards.nth(i).locator('a')).toHaveAttribute('href', `${l.prefix}${path}`);
    }
    // Only the network that is still being built says so.
    await expect(page.locator('#services [data-status="proposed"]')).toHaveCount(1);
    await expect(cards.nth(3).locator('[data-status="proposed"]')).toBeVisible();
    await expect(page.locator('#process ol h3')).toHaveText(l.steps);
    await page.locator('[data-final-cta]').getByRole('link', { name: l.contact }).click();
    await expect(page).toHaveURL(new RegExp(`${l.prefix}/contact$`));
  });

  test(`${l.path}: the whole page is in the server HTML, its links in the page's language`, async ({ request }) => {
    const html = await (await request.get(l.path)).text();
    for (const heading of l.headings) expect(html, heading).toContain(heading);
    expect(html).not.toMatch(UNPROVEN);
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const hrefs = tags(main, 'a').map(a => a.href);
    for (const path of [...BRANDS.map(brand => brand.path), '/ecosystem', '/supply-chain', '/corridors', '/insights', '/activities', '/about']) expect(hrefs, path).toContain(`${l.prefix}${path}`);
    // The page-scoped Chinese and Korean procurement pages are the only links out of the language.
    const others = hrefs.filter(href => (l.lang === 'vi' ? !/^(\/vi(\/|$)|#)/.test(href) : /^\/vi(\/|$)/.test(href)));
    expect(others).toEqual(l.lang === 'vi' ? ['/zh-cn/cassava-chips', '/ko/tapioca-chips'] : []);
  });

  test(`${l.path}: no horizontal scroll from 320 to 1920 px`, async ({ page }) => {
    for (const width of [320, 375, 600, 768, 1023, 1024, 1240, 1280, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(l.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}

test('the three corridors lead to their pages; the one in development says so', async ({ page }) => {
  await page.goto('/');
  const corridors = page.locator('#network ul').first().locator('li');
  expect(await corridors.locator('a').evaluateAll(links => links.map(a => a.getAttribute('href')))).toEqual(['/corridors/us-vietnam', '/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia']);
  await expect(corridors.first()).toContainText('In development');
  await expect(corridors.locator('[data-status="proposed"]')).toHaveCount(1);
});
