// @ts-check
import { test, expect } from '@playwright/test';
import { abs } from './html.js';

/**
 * The business architecture's pages, in English and Vietnamese: /ecosystem, the three business lines (Agricultural Trade
 * under /ecosystem, Sourcing & International Trade at /trade-solutions, Logistics Services at /logistics), the integrated
 * supply chain capability (/supply-chain), the cargo program in development (/logistics/commerce-cargo), the strategic
 * projects (/about/strategic-projects), /corridors and the three trade corridors; and the header that leads to them.
 * Head tags, canonical and hreflang of every URL are checked with every page in next.spec.js; here: unknown names and the
 * retired PR #59 URLs are 404s, the sitemap lists every page with its alternate, the menus work on a desktop and in the
 * phone drawer, and each page's call to action.
 */
const KEYS = [
  '/ecosystem', '/ecosystem/agri-trade', '/trade-solutions', '/logistics', '/supply-chain', '/logistics/commerce-cargo', '/about/strategic-projects',
  '/corridors', '/corridors/us-vietnam', '/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia',
];

test('a name that is no line, corridor or program is the 404, in both languages; one URL per page', async ({ request }) => {
  for (const path of ['/ecosystem/strategic-ventures', '/ecosystem/commerce-cargo', '/ecosystem/agri-trade/commerce-cargo', '/corridors/us-cambodia', '/vi/corridors/c1',
    // The duplicates PR #59 had made (a line's or the capability's second URL) are gone, never published.
    '/ecosystem/trade-services', '/ecosystem/supply-chain', '/ecosystem/supply-chain/commerce-cargo', '/vi/ecosystem/supply-chain', '/ecosystem/logistics']) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  }
});

test('the sitemap lists every page in English and Vietnamese, each with its alternate', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const key of KEYS) {
    for (const loc of [abs(key), abs(`/vi${key}`)]) {
      const entry = xml.match(new RegExp(`<url><loc>${loc.replaceAll('.', String.raw`\.`)}</loc>(.*?)</url>`))?.[1];
      expect(entry, loc).toBeTruthy();
      expect(entry).toContain(`hreflang="vi" href="${abs(`/vi${key}`)}"`);
      expect(entry).toContain(`hreflang="x-default" href="${abs(key)}"`);
    }
  }
});

test('the header leads to every line, the cargo program, the supply chain and every corridor; the menus close on Escape', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'chromium-mobile';
  await page.goto('/vi');
  const nav = page.locator('.site-nav');
  // A click before hydration does nothing: retry until the drawer or the menu reacts.
  const open = async label => {
    if (phone && !(await nav.locator('.nav-links-wrap.nav-open').count())) {
      await expect(async () => {
        await nav.locator('.mobile-toggle').click();
        await expect(nav.locator('.nav-links-wrap')).toHaveClass(/nav-open/, { timeout: 2_000 });
      }).toPass({ timeout: 15_000 });
    }
    const chevron = nav.getByRole('button', { name: `${label} submenu` });
    await expect(async () => {
      if ((await chevron.getAttribute('aria-expanded')) !== 'true') await chevron.click();
      await expect(chevron).toHaveAttribute('aria-expanded', 'true', { timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    return nav.locator('.dropdown-panel');
  };

  const ecosystem = await open('Hệ sinh thái HMV');
  await expect(ecosystem.locator('a')).toHaveText(['Thương mại nông sản', 'Tìm nguồn & Thương mại quốc tế', 'Dịch vụ logistics',
    'Chương trình cargo cho doanh nghiệp fulfillment', 'Chuỗi cung ứng tích hợp']);
  await page.keyboard.press('Escape');
  await expect(nav.locator('.dropdown-panel')).toHaveCount(0);

  const markets = await open('Thị trường');
  await expect(markets.locator('a')).toHaveText(['Hoa Kỳ → Việt Nam', 'Việt Nam & Campuchia → Toàn cầu', 'Việt Nam ↔ Campuchia']);
  await markets.getByRole('link', { name: 'Việt Nam ↔ Campuchia' }).click();
  await expect(page).toHaveURL(/\/vi\/corridors\/vietnam-cambodia$/);
  await expect(page.locator('h1')).toHaveText('Việt Nam – Campuchia');
  await expect(nav.locator('.dropdown-panel')).toHaveCount(0);
  await expect(nav.locator('a.nav-active')).toHaveAttribute('href', '/vi/corridors');

  await (await open('Hệ sinh thái HMV')).getByRole('link', { name: 'Chương trình cargo cho doanh nghiệp fulfillment' }).click();
  await expect(page).toHaveURL(/\/vi\/logistics\/commerce-cargo$/);
  await expect(page.locator('h1')).toHaveText('Chương trình cargo cho doanh nghiệp fulfillment');
  // Nothing in the header is Strategic Ventures, wind energy or the regulations library.
  await expect(nav).not.toContainText(/điện gió|dự án chiến lược|thông tư/i);
});

test('calls to action: the catalogue on Agricultural Trade, a sourcing request on Sourcing & International Trade, the route assessment on Vietnam–Cambodia, the three intakes on Supply Chain', async ({ page }) => {
  const cta = page.locator('section[aria-labelledby="cta-title"]');
  // Agricultural Trade: the button names the supply the desk takes (Vietnam & Cambodia), never U.S. sourcing.
  await page.goto('/vi/ecosystem/agri-trade');
  await expect(cta.getByRole('button')).toHaveText('Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia');
  await page.goto('/ecosystem/agri-trade');
  await expect(cta.getByRole('button')).toHaveText('Request Vietnam & Cambodia Agricultural Supply');
  await expect(cta.getByRole('button')).not.toContainText(/U\.S\./);
  await expect(async () => {
    await cta.getByRole('button', { name: 'Request Vietnam & Cambodia Agricultural Supply' }).click();
    await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  // Sourcing & International Trade: the closing opens the Trade Desk on a sourcing request (a product outside the catalogue).
  await page.goto('/trade-solutions');
  const closing = page.locator('section[aria-labelledby="trade-closing-title"]');
  await expect(closing.getByRole('button')).toHaveText(['Send a sourcing request', 'Request agricultural supply']);
  await expect(async () => {
    await closing.getByRole('button', { name: 'Send a sourcing request' }).click();
    await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  await expect(page.getByRole('dialog').getByLabel('Product description')).toBeVisible();

  await page.goto('/corridors/vietnam-cambodia');
  await cta.getByRole('link', { name: 'Request a route assessment' }).click();
  await expect(page).toHaveURL(/\/logistics\/vietnam-cambodia-consolidation#route-assessment$/);
  await expect(page.locator('#route-assessment')).toBeVisible();

  await page.goto('/vi/supply-chain');
  await expect(cta.getByRole('button')).toHaveText(['Gửi yêu cầu nguồn nông sản', 'Gửi yêu cầu tìm nguồn hàng']);
  await cta.getByRole('link', { name: 'Gửi yêu cầu logistics' }).click();
  await expect(page).toHaveURL(/\/vi\/contact\?service=logistics$/);
});

test('C1 (U.S. → Vietnam), in development: no call to action that could not be completed, its notice instead', async ({ page }) => {
  for (const [path, notice] of [
    ['/corridors/us-vietnam', 'HMV does not yet take U.S. sourcing requests through this website.'],
    ['/vi/corridors/us-vietnam', 'HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này.'],
  ]) {
    await page.goto(path);
    const main = page.locator('main');
    const cta = page.locator('section[aria-labelledby="cta-title"]');
    await expect(cta).toContainText(notice);
    await expect(cta.locator('a, button')).toHaveCount(0);
    // Nothing on the page opens the Trade Desk or leads to an inquiry form.
    await expect(main.locator('button, form')).toHaveCount(0);
    await expect(main.locator('a[href*="contact"], a[href*="trade-desk"], a[href*="#route-assessment"]')).toHaveCount(0);
  }
  // The corridor overview's C1 card leads to the corridor page only.
  await page.goto('/corridors');
  const card = page.locator('#corridors li').first();
  await expect(card.locator('[data-status="proposed"]')).toBeVisible();
  await expect(card.locator('a')).toHaveCount(1);
  await expect(card.locator('a')).toHaveAttribute('href', '/corridors/us-vietnam');

  // Agricultural Trade says the same: U.S. sourcing in development, no U.S. request taken through the website.
  for (const [path, notTaken, old] of [
    ['/ecosystem/agri-trade', 'HMV does not yet take U.S. sourcing requests through this website', /reviewed request by request|reviewed case by case/],
    ['/vi/ecosystem/agri-trade', 'HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này', /xem xét theo từng yêu cầu|xem xét theo từng trường hợp/],
  ]) {
    await page.goto(path);
    const us = page.locator('[data-delivery="hmv"] li').filter({ has: page.locator('[data-status="proposed"]') });
    await expect(us).toContainText(notTaken);
    await expect(page.locator('h1 + p')).toContainText(notTaken);
    await expect(page.locator('main')).not.toContainText(old);
  }
});

// The cargo program's own intake (POST /api/commerce-cargo): aggregated volumes and choices, never free text, so no seller name
// or contact can be entered; the generic logistics form is not reached from the page.
test('the cargo program: its assessment form posts aggregates and the partner contact only, the reference after a 201, a lead without personal data', async ({ page }) => {
  const posted = [];
  await page.route('**/api/commerce-cargo', async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
  });
  await page.goto('/vi/logistics/commerce-cargo', { waitUntil: 'networkidle' });
  const form = page.locator('#request form');
  await expect(form.locator('textarea')).toHaveCount(0);
  await expect(page.locator('main a[href*="/contact"]')).toHaveCount(0);
  await form.getByRole('button', { name: 'Gửi yêu cầu đánh giá' }).click();
  await expect(form.locator('p[id$="-error"]').first()).toBeVisible();
  expect(posted).toEqual([]);
  await form.getByLabel('Số lượng SKU').fill('120');
  await form.getByLabel(/^Số kg mỗi tháng/).fill('800');
  await form.getByLabel(/^Số CBM mỗi tháng/).fill('4,5');
  await form.getByLabel('Tần suất gửi hàng').selectOption('weekly');
  await form.getByLabel('Nơi đi').selectOption('vietnam');
  await form.getByLabel('Điểm đến chính').selectOption('north-america');
  await form.getByLabel(/^Công ty/).fill('Fulfillment Co');
  await form.getByLabel(/^Email doanh nghiệp/).fill('ops@fulfillment.example');
  await form.getByRole('checkbox').check();
  await form.getByRole('button', { name: 'Gửi yêu cầu đánh giá' }).click();
  await expect(page.getByText('HMV-2026-7KQ4XM')).toBeVisible();
  expect(posted).toHaveLength(1);
  expect(Object.keys(posted[0]).sort()).toEqual(['consent', 'contact', 'context', 'destination', 'frequency', 'idempotencyKey', 'locale', 'monthlyCbm',
    'monthlyKg', 'origin', 'service', 'skus', 'source', 'website']);
  expect(posted[0]).toMatchObject({ service: 'commerce-cargo-assessment', source: 'commerce_cargo', skus: '120', monthlyKg: '800', monthlyCbm: '4,5', frequency: 'weekly', origin: 'vietnam', destination: 'north-america' });
  const events = await page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
  expect(events).toEqual([{ event: 'generate_lead', product: 'commerce-cargo-assessment', locale: 'vi', route: 'commerce_cargo_assessment' }]);
});

// No delivery adapter in this environment (playwright.next.config.js): the real endpoint validates first. Seller data sent
// straight to the API is a 400 before any delivery question; a valid request is then a 503.
test('the real cargo program endpoint: seller data refused (400), the general logistics contract refused, a valid request 503 without delivery', async ({ request }) => {
  const valid = {
    idempotencyKey: '6e3d9f21-4b5c-4d7e-8f90-2b3c4d5e6f70', locale: 'en', service: 'commerce-cargo-assessment', source: 'commerce_cargo',
    skus: 120, monthlyKg: 800, frequency: 'weekly', origin: 'vietnam', destination: 'europe',
    contact: { company: 'Fulfillment Co', email: 'ops@fulfillment.example' }, consent: { contact: true },
  };
  for (const seller of [{ sellers: [{ name: 'Nguyen Van A', email: 'seller@example.com' }] }, { notes: 'Seller: Nguyen Van A' }, { contact: { ...valid.contact, sellerName: 'Nguyen Van A' } }]) {
    const refused = await request.post('/api/commerce-cargo', { data: { ...valid, ...seller } });
    expect([refused.status(), (await refused.json()).fields]).toEqual([400, ['unexpected']]);
  }
  const text = await request.post('/api/commerce-cargo', { data: { ...valid, skus: '120 SKUs of Nguyen Van A' } });
  expect([text.status(), (await text.json()).fields]).toEqual([400, ['skus']]);
  const general = await request.post('/api/logistics-inquiry', { data: { ...valid, idempotencyKey: '6e3d9f21-4b5c-4d7e-8f90-2b3c4d5e6f71' } });
  expect(general.status()).toBe(400);
  expect((await request.post('/api/commerce-cargo', { data: valid })).status()).toBe(503);
});

test('no horizontal overflow on the pages, from a 320 px phone to the desktop', async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const key of ['/ecosystem', '/vi/supply-chain', '/logistics/commerce-cargo', '/vi/about/strategic-projects', '/vi/corridors', '/corridors/us-vietnam', '/ecosystem/agri-trade', '/vi/ecosystem/agri-trade']) {
      await page.goto(key);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${key} ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
