// @ts-check
import { test, expect } from '../support/e2e.js';
import { tags } from './html.js';

/**
 * Logistics & Supply Chain Coordination (/supply-chain), the capability the four brands share, and the About page: neither
 * scrolls sideways from 320 px, in both languages; the capability names no fifth brand, says who performs each step and
 * which brands it serves, and carries the logistics guides; the Vietnamese headings are in sentence case.
 */
const PAGES = ['/supply-chain', '/vi/supply-chain', '/about', '/vi/about'];

for (const path of PAGES) {
  test(`${path}: no horizontal scroll from 320 px`, async ({ page }) => {
    for (const width of [320, 390, 768, 1079, 1080, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
  });
}

test('the shared capability: five steps, each with who performs it and the brands it serves; one call to action, a logistics inquiry', async ({ page }) => {
  for (const [path, prefix] of [['/supply-chain', ''], ['/vi/supply-chain', '/vi']]) {
    await page.goto(path);
    const steps = page.locator('#steps ol > li');
    await expect(steps).toHaveCount(5);
    for (let i = 0; i < 5; i++) {
      await expect(steps.nth(i)).toHaveAttribute('data-delivery', /^(hmv|ecosystem|partner)$/);
      expect(await steps.nth(i).locator('li[data-brand] a').count(), `${path} step ${i + 1}`).toBeGreaterThan(0);
    }
    // Four brands, and only four: the capability is never presented as "HMV Logistics".
    await expect(page.locator('main')).not.toContainText(/HMV Logistics/);
    const ctas = page.locator('[data-final-cta]').locator('a, button');
    await expect(ctas).toHaveCount(1);
    await expect(ctas).toHaveAttribute('href', `${prefix}/contact?service=logistics&from=supply_chain`);
  }
});

test('a business customer: from the homepage to a quotation for their lane, the choice kept to the record, through a change and another language, without typing again', async ({ page }) => {
  /** @type {any[]} */
  const posted = [];
  await page.route('**/api/logistics-inquiry', async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
  });
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await page.getByRole('link', { name: 'Chọn tuyến của bạn' }).click();
  await expect(page).toHaveURL(/\/vi\/supply-chain#freight$/);
  await page.getByRole('link', { name: 'Báo giá tuyến Hoa Kỳ' }).click();
  await expect(page).toHaveURL(/\/vi\/contact\?service=logistics&market=us&from=supply_chain$/);
  const field = name => page.locator(`main form [data-field="${name}"]`);
  await expect(field('market')).toHaveValue('us');
  await field('need').selectOption('sea');
  for (const [name, value] of Object.entries({ origin: 'Bình Dương', destination: 'Long Beach, CA 90802', cargo: 'Đồ gỗ', volume: '1 x 40HC', 'contact.email': 'ops@example.com' })) await field(name).fill(value);
  await field('need').selectOption('air');
  await expect(field('cargo')).toHaveValue('Đồ gỗ');
  await page.evaluate(() => document.querySelector('form')?.scrollIntoView());
  // The switcher of the header on a wide window, of the menu on a phone.
  if ((page.viewportSize()?.width ?? 0) <= 1079) await page.locator('.mobile-toggle').click();
  await page.locator('button.hmv-lang-trigger:visible').first().click();
  await page.getByRole('menuitem', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/contact\?service=logistics&market=us&from=supply_chain$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  for (const [name, value] of Object.entries({ need: 'air', market: 'us', origin: 'Bình Dương', cargo: 'Đồ gỗ', 'contact.email': 'ops@example.com' })) await expect(field(name)).toHaveValue(value);
  await field('consent.contact').check();
  await page.locator('main form button[type="submit"]').click();
  await expect(page.getByText('HMV-2026-7KQ4XM')).toBeVisible();
  expect(posted).toHaveLength(1);
  expect(posted[0]).toMatchObject({ service: 'general-logistics-inquiry', source: 'supply_chain_freight', locale: 'en', need: 'air', market: 'us', cargo: 'Đồ gỗ' });
});

test('every market opens the form on it, and each can be changed for another; the homepage asks for a quotation in one step', async ({ page }) => {
  const market = page.locator('main form [data-field="market"]');
  for (const [name, id] of [['Hoa Kỳ', 'us'], ['Indonesia', 'indonesia'], ['Singapore', 'singapore'], ['Malaysia', 'malaysia'], ['Đài Loan', 'taiwan'], ['Hàn Quốc', 'korea'], ['Canada', 'canada']]) {
    await page.goto('/vi/supply-chain');
    await page.locator(`#freight a[href*="market=${id}&"]`).click();
    await expect(market).toHaveValue(id);
    const other = id === 'us' ? 'canada' : 'us';
    await market.selectOption(other);
    await expect(market, name).toHaveValue(other);
  }
  await page.goto('/');
  await page.getByRole('link', { name: 'Request a freight quote' }).click();
  await expect(page).toHaveURL(/\/contact\?service=logistics&from=home$/);
  await expect(page.locator('main form [data-field="need"]')).toHaveValue('');
});

test('the guides on ports, charges and delivery terms are linked in the page\'s language', async ({ request }) => {
  for (const [path, slugs] of [
    ['/supply-chain', ['/blog/cargo-arrived-at-port-not-released', '/blog/demurrage-detention-storage-charges', '/blog/fob-vs-cif-buyer-guide']],
    ['/vi/supply-chain', ['/vi/tin-tuc/hang-ve-cang-chua-lay-duoc', '/vi/tin-tuc/phi-dem-det-storage', '/vi/tin-tuc/fob-va-cif-khac-nhau-the-nao']],
  ]) {
    const html = await (await request.get(path)).text();
    const guides = html.slice(html.indexOf('id="guides"'), html.indexOf('data-final-cta'));
    expect(tags(guides, 'a').map(a => a.href)).toEqual(slugs);
  }
});

test('the Vietnamese capability and About headings are in sentence case', async ({ page }) => {
  await page.goto('/vi/supply-chain');
  await expect(page.locator('main h2')).toHaveText([
    'Báo giá vận chuyển cho lô hàng của bạn', 'Những gì được điều phối trong một giao dịch', 'Điều phối logistics gồm những gì', 'Hình thức dịch vụ', 'Đóng gói xuất khẩu qua hình ảnh',
    'Hướng dẫn về cảng, chi phí và điều kiện giao hàng', 'Bạn đang chuẩn bị một lô hàng?',
  ]);
  // No wind energy, no "closed-loop" operation: the strategic projects have their own page, the steps are coordinated.
  await expect(page.locator('main')).not.toContainText(/điện gió|khép kín|Net Zero/);
  await page.goto('/vi/about');
  for (const heading of ['Tầm nhìn, sứ mệnh và giá trị cốt lõi', '4 giá trị cốt lõi', 'Hội đồng sáng lập HMV Global']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});
