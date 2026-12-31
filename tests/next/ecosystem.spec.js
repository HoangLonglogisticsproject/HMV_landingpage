// @ts-check
import { test, expect } from '../support/e2e.js';
import { abs, head, tags } from './html.js';

/**
 * The brand architecture's pages, in English and Vietnamese: Our Ecosystems (/ecosystem), the four brands (HMV Global AgriTrade and
 * HMV Global Commerce Network under /ecosystem, HMV Global Logistics at /logistics, HMV Global Sourcing at /trade-solutions), the capability
 * they share (/supply-chain), the strategic projects (/about/strategic-projects), /corridors and the three trade corridors;
 * and the header that leads to them. Head tags, canonical and hreflang of every URL are checked with every page in
 * next.spec.js; here: unknown names are 404s and moved ones redirect once, the sitemap lists every page with its alternate,
 * the menu works on a desktop and in the phone drawer, each page's call to action and structured data, and the partnership
 * assessment of HMV Global Commerce Network.
 */
const BRANDS = [
  { name: 'HMV Global AgriTrade', path: '/ecosystem/agri-trade' },
  { name: 'HMV Global Logistics', path: '/logistics' },
  { name: 'HMV Global Sourcing', path: '/trade-solutions' },
  { name: 'HMV Global Commerce Network', path: '/ecosystem/commerce-network' },
];
const KEYS = [
  '/ecosystem', ...BRANDS.map(brand => brand.path), '/supply-chain', '/about/strategic-projects',
  '/corridors', '/corridors/us-vietnam', '/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia',
];
const cta = page => page.locator('[data-final-cta]');
const desk = page => page.getByRole('dialog', { name: 'HMV Trade Desk' });

test('a name that is no brand or corridor is the 404, in both languages; one URL per page', async ({ request }) => {
  for (const path of ['/ecosystem/strategic-ventures', '/ecosystem/commerce-cargo', '/ecosystem/agri-trade/commerce-cargo', '/corridors/us-cambodia', '/vi/corridors/c1',
    // A brand has one page, at the URL that was indexed first: never a second one under /ecosystem, nor a logistics brand.
    '/ecosystem/border-trade', '/ecosystem/sourcing', '/vi/ecosystem/border-trade', '/ecosystem/trade-services', '/ecosystem/supply-chain', '/vi/ecosystem/supply-chain', '/ecosystem/logistics']) {
    expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(404);
  }
});

test('the sitemap lists every page in English and Vietnamese, each with its alternate; the moved cargo page is not in it', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const key of KEYS) {
    for (const loc of [abs(key), abs(`/vi${key}`)]) {
      const entry = xml.match(new RegExp(`<url><loc>${loc.replaceAll('.', String.raw`\.`)}</loc>(.*?)</url>`))?.[1];
      expect(entry, loc).toBeTruthy();
      expect(entry).toContain(`hreflang="vi" href="${abs(`/vi${key}`)}"`);
      expect(entry).toContain(`hreflang="x-default" href="${abs(key)}"`);
    }
  }
  expect(xml).not.toContain('commerce-cargo');
});

test('the header leads to Our Ecosystems and, under Our Services, to exactly the four brands; the menu closes on Escape', async ({ page }, testInfo) => {
  const phone = testInfo.project.name === 'chromium-mobile';
  await page.goto('/vi');
  const nav = page.locator('.site-nav');
  // The full row's lists are drawn outside the header; the drawer's are in it.
  const menu = phone ? nav.locator('#services-menu') : page.locator('[role=menu]').first();
  const services = nav.getByRole('button', { name: 'Dịch vụ' });
  // A click before hydration does nothing: retry until the drawer or the menu reacts.
  const open = async () => {
    if (phone && !(await nav.locator('.nav-links-wrap.nav-open').count())) {
      await expect(async () => {
        await nav.locator('.mobile-toggle').click();
        await expect(nav.locator('.nav-links-wrap')).toHaveClass(/nav-open/, { timeout: 2_000 });
      }).toPass({ timeout: 15_000 });
    }
    await expect(async () => {
      if ((await services.getAttribute('aria-expanded')) !== 'true') await services.click();
      await expect(menu).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
  };

  await open();
  await expect(nav.locator('.nav-center > a, .nav-toggle')).toHaveText(['Trang chủ', 'Hệ sinh thái', 'Dịch vụ', 'Về HMV', 'Góc nhìn', 'Liên hệ']);
  const links = phone ? menu.locator('> ul > li').locator('> a, > div > button') : menu.locator('> *');
  // AgriTrade opens its own pages, its page first; the others are links.
  expect(await links.evaluateAll(all => all.map(a => a.getAttribute('href')))).toEqual([null, ...BRANDS.slice(1).map(brand => `/vi${brand.path}`)]);
  await links.first().click();
  const pages = phone ? menu.locator('#brand-menu a') : page.locator('[role=menu]').nth(1).locator('a');
  await expect(pages.first()).toBeInViewport({ ratio: 1 });
  expect(await pages.evaluateAll(all => all.map(a => a.getAttribute('href')))).toEqual(['/vi/ecosystem/agri-trade', '/vi/ecosystem/agri-trade/products', '/vi/san-pham/trai-cay-tuoi', '/vi/san-pham/gia-vi-hat-dieu', '/vi/san-pham/san-tinh-bot-san', '/vi/ecosystem/agri-trade/imports/us']);
  // Past the 100 ms after which a mouse over AgriTrade opens its pages: a visitor's Escape comes later than a script's.
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await expect(pages.first()).toBeHidden();
  // Beside the parent's logo the names are short.
  for (const [i, { name }] of BRANDS.entries()) {
    await expect(links.nth(i)).toContainText(name.replace('HMV Global ', ''));
    await expect(links.nth(i)).not.toContainText('HMV');
    expect((await links.nth(i).boundingBox())?.width ?? 0, name).toBeGreaterThan(200);
  }
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  await open();
  await links.nth(2).click();
  await expect(page).toHaveURL(/\/vi\/trade-solutions$/);
  await expect(page.locator('h1')).toContainText('HMV Global Sourcing');
  await expect(menu).toBeHidden();
  // In the drawer, closed by now, the entry is out of sight: found by its class.
  await expect(nav.locator('.nav-toggle')).toHaveClass(/nav-active/);

  if (phone) await nav.locator('.mobile-toggle').click();
  await nav.getByRole('link', { name: 'Hệ sinh thái' }).click();
  await expect(page).toHaveURL(/\/vi\/ecosystem$/);
  await expect(nav.locator('a.nav-active')).toHaveAttribute('href', '/vi/ecosystem');
  // Neither the products nor a logistics brand, the strategic projects or the regulations are in the header.
  await expect(nav.locator('.nav-center > a[href*="/san-pham"], a[href*="/supply-chain"], a[href*="/strategic-projects"], a[href*="/regulations"]')).toHaveCount(0);
});

test('Our Ecosystems: the four brands around the parent, their part in the whole, the shared capability, the corridors and the partners', async ({ page }) => {
  await page.goto('/ecosystem');
  const orbit = page.locator('figure li[data-brand]');
  await expect(orbit).toHaveCount(4);
  for (const [i, { name, path }] of BRANDS.entries()) {
    await expect(orbit.nth(i)).toContainText(name);
    await expect(orbit.nth(i).locator('a')).toHaveAttribute('href', path);
  }
  await expect(page.locator('#capability ol h3')).toHaveCount(5);
  await expect(page.locator('#capability a[href="/supply-chain"]')).toBeVisible();
  await expect(page.locator('#network a[href^="/corridors/"]')).toHaveCount(3);
  // More than one legal entity can take part: the note says so, without naming a relationship.
  await expect(page.locator('[data-legal-note]')).toBeVisible();
  // One call to action per brand, each to the intake that takes it.
  await expect(cta(page).locator('a, button')).toHaveText(['Request agricultural supply', 'Request a freight quote', 'Send a sourcing request', 'Discuss a partnership']);
});

test('each brand page: its breadcrumb, one h1 with its name, and structured data for what is in operation only', async ({ request }) => {
  for (const [prefix, home] of [['', 'Home'], ['/vi', 'Trang chủ']]) {
    for (const { name, path } of BRANDS) {
      const url = `${prefix}${path}`;
      const html = await (await request.get(url)).text();
      expect(head(html).h1, url).toContain(name);
      const data = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]));
      const trail = data.find(d => d['@type'] === 'BreadcrumbList');
      expect(trail.itemListElement.map(item => item.name), url).toEqual([home, name]);
      const service = data.find(d => d['@type'] === 'Service');
      if (name === 'HMV Global Commerce Network') expect(service, url).toBeUndefined();
      else expect(service, url).toMatchObject({ name, url: abs(url), provider: { '@id': `${abs('/')}/#organization` } });
      // No offer, rating or review is ever stated.
      expect(JSON.stringify(data), url).not.toMatch(/"(offers|review|aggregateRating|FAQPage)"/);
    }
  }
});

test('calls to action: a quotation on HMV Global AgriTrade, a freight quotation on HMV Global Logistics, a sourcing request on HMV Global Sourcing, a logistics inquiry on the shared capability', async ({ page }) => {
  await page.goto('/vi/ecosystem/agri-trade', { waitUntil: 'networkidle' });
  await expect(cta(page).getByRole('button')).toHaveText(['Yêu cầu báo giá', 'Trao đổi với HMV Trade Desk']);

  await page.goto('/trade-solutions', { waitUntil: 'networkidle' });
  await cta(page).getByRole('button', { name: 'Send a sourcing request' }).click();
  await expect(desk(page)).toBeVisible();
  await expect(desk(page).getByLabel('Product description')).toBeVisible();

  await page.goto('/logistics', { waitUntil: 'networkidle' });
  await cta(page).getByRole('link', { name: 'Request a freight quote' }).click();
  await expect(page).toHaveURL(/\/contact\?service=logistics&from=logistics$/);
  // The shared truck to Cambodia keeps its own page and its own form.
  await page.goto('/logistics');
  await expect(page.locator('main a[href^="/logistics/vietnam-cambodia-consolidation"]').first()).toBeVisible();

  await page.goto('/vi/supply-chain', { waitUntil: 'networkidle' });
  await cta(page).getByRole('link', { name: 'Gửi yêu cầu logistics' }).click();
  await expect(page).toHaveURL(/\/vi\/contact\?service=logistics&from=supply_chain$/);
});

// This build is a review copy, which shows the prepared page of U.S. imports: the corridor leads to its specifications. As the public site
// says it while that page is not published: tests/unit/views/corridors/CorridorPages.test.js.
test('C1 (U.S. – Vietnam), in development: no call to action that could not be completed, its notice and the specifications instead', async ({ page }) => {
  for (const [path, notice, imports] of [
    ['/corridors/us-vietnam', 'it does not take U.S. buying or supply requests through this website yet.', '/ecosystem/agri-trade/imports/us'],
    ['/vi/corridors/us-vietnam', 'chưa tiếp nhận yêu cầu mua hoặc chào hàng từ Hoa Kỳ qua website này.', '/vi/ecosystem/agri-trade/imports/us'],
  ]) {
    await page.goto(path);
    const main = page.locator('main');
    await expect(cta(page)).toContainText(notice);
    await expect(cta(page).locator('a, button')).toHaveCount(1);
    await expect(cta(page).locator('a')).toHaveAttribute('href', imports);
    // Nothing on the page opens the Trade Desk or leads to an inquiry form.
    await expect(main.locator('button, form')).toHaveCount(0);
    await expect(main.locator('a[href*="contact"], a[href*="trade-desk"], a[href*="#route-assessment"]')).toHaveCount(0);
  }
  // The corridor overview's C1 entry says it is in development and leads to the corridor page only.
  await page.goto('/corridors');
  const card = page.locator('#corridors li').first();
  await expect(card.locator('[data-status="proposed"]')).toBeVisible();
  await expect(card.locator('a')).toHaveCount(1);
  await expect(card.locator('a')).toHaveAttribute('href', '/corridors/us-vietnam');
});

// The partnership assessment (POST /api/commerce-cargo): aggregated volumes and choices, never free text, so no seller name
// or contact can be entered; the generic logistics form is not reached from the page.
test('HMV Global Commerce Network: its assessment form posts aggregates and the partner contact only, the reference after a 201, a lead without personal data', async ({ page }) => {
  const posted = [];
  await page.route('**/api/commerce-cargo', async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
  });
  await page.goto('/vi/ecosystem/commerce-network', { waitUntil: 'networkidle' });
  // In development, said where the visitor starts; the brand's own call to action leads to the form.
  await expect(page.locator('section[aria-labelledby="page-title"] [data-status="proposed"]')).toBeVisible();
  await page.locator('section[aria-labelledby="page-title"]').getByRole('link', { name: 'Trao đổi hợp tác' }).click();
  await expect(page).toHaveURL(/#request$/);
  const form = page.locator('#request form');
  await expect(form).toBeInViewport();
  await expect(form.locator('textarea')).toHaveCount(0);
  await expect(page.locator('main a[href*="/contact"]')).toHaveCount(1);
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

// The real endpoint validates first: seller data sent straight to the API is a 400 before any delivery question (a valid
// request: inquiry-endpoints.local-build.spec.js).
test('the real partnership endpoint: seller data refused (400), the general logistics contract refused', async ({ request }) => {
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
});

test('internal links: the home page and Our Ecosystems reach every brand, each brand page the pages that back it, in the page\'s language', async ({ request }) => {
  const links = async path => {
    const html = await (await request.get(path)).text();
    return tags(html.slice(html.indexOf('<main'), html.indexOf('</main>')), 'a').map(a => a.href);
  };
  for (const prefix of ['', '/vi']) {
    for (const from of [prefix || '/', `${prefix}/ecosystem`]) {
      const hrefs = await links(from);
      for (const { path } of BRANDS) expect(hrefs, `${from} → ${path}`).toContain(`${prefix}${path}`);
    }
    const catalogue = `${prefix}/ecosystem/agri-trade/products`;
    for (const [from, to] of [
      ['/ecosystem/agri-trade', [catalogue, `${prefix}/supply-chain`]],
      ['/logistics', [`${prefix}/logistics/vietnam-cambodia-consolidation`, `${prefix}/corridors/vietnam-cambodia`, `${prefix}/supply-chain`]],
      ['/trade-solutions', [catalogue, `${prefix}/supply-chain`, '/zh-cn/cassava-chips']],
      ['/ecosystem/commerce-network', [`${prefix}/ecosystem`]],
      ['/supply-chain', BRANDS.map(brand => `${prefix}${brand.path}`)],
      ['/corridors/vietnam-cambodia', [`${prefix}/logistics`, `${prefix}/trade-solutions`]],
    ]) {
      const hrefs = await links(`${prefix}${from}`);
      for (const href of to) expect(hrefs, `${prefix}${from} → ${href}`).toContain(href);
    }
  }
});

test('no horizontal overflow on the pages, from a 320 px phone to the desktop', async ({ page }) => {
  test.setTimeout(120_000);
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const key of KEYS.flatMap((path, i) => (i % 2 ? [path] : [`/vi${path}`])).concat('/ecosystem', '/vi/ecosystem/agri-trade', '/logistics', '/vi/trade-solutions')) {
      await page.goto(key);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${key} ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
