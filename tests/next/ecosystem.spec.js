// @ts-check
import { test, expect } from '@playwright/test';
import { abs } from './html.js';

/**
 * The brand architecture's pages (/ecosystem, the three business lines, Commerce Cargo, /corridors and the three trade
 * corridors, in English and Vietnamese) and the header that leads to them. Head tags, canonical and hreflang of every URL
 * are checked with every page in next.spec.js; here: unknown names are 404s, the sitemap lists every page with its
 * alternate, the menus work on a desktop and in the phone drawer, and each page's call to action.
 */
const KEYS = [
  '/ecosystem', '/ecosystem/agri-trade', '/ecosystem/trade-services', '/ecosystem/supply-chain', '/ecosystem/supply-chain/commerce-cargo',
  '/corridors', '/corridors/us-vietnam', '/corridors/vietnam-cambodia-global', '/corridors/vietnam-cambodia',
];

test('a name that is no line, corridor or program is the 404, in both languages', async ({ request }) => {
  for (const path of ['/ecosystem/strategic-ventures', '/ecosystem/commerce-cargo', '/ecosystem/agri-trade/commerce-cargo', '/corridors/us-cambodia', '/vi/corridors/c1']) {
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

test('the header leads to every line, Commerce Cargo and every corridor; the menus close on Escape', async ({ page }, testInfo) => {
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
  await expect(ecosystem.locator('a')).toHaveText(['HMV Agri Trade', 'HMV Trade Services', 'HMV Supply Chain', 'Commerce Cargo']);
  await page.keyboard.press('Escape');
  await expect(nav.locator('.dropdown-panel')).toHaveCount(0);

  const markets = await open('Thị trường');
  await expect(markets.locator('a')).toHaveText(['Hoa Kỳ → Việt Nam', 'Việt Nam & Campuchia → Toàn cầu', 'Việt Nam ↔ Campuchia']);
  await markets.getByRole('link', { name: 'Việt Nam ↔ Campuchia' }).click();
  await expect(page).toHaveURL(/\/vi\/corridors\/vietnam-cambodia$/);
  await expect(page.locator('h1')).toHaveText('Việt Nam – Campuchia');
  await expect(nav.locator('.dropdown-panel')).toHaveCount(0);
  await expect(nav.locator('a.nav-active')).toHaveAttribute('href', '/vi/corridors');

  await (await open('Hệ sinh thái HMV')).getByRole('link', { name: 'Commerce Cargo' }).click();
  await expect(page).toHaveURL(/\/vi\/ecosystem\/supply-chain\/commerce-cargo$/);
  await expect(page.locator('h1')).toContainText('Commerce Cargo');
  // Nothing in the header is Strategic Ventures, wind energy or the regulations library.
  await expect(nav).not.toContainText(/điện gió|dự án chiến lược|thông tư/i);
});

test('calls to action: the Trade Desk on a trade page, the route assessment on Vietnam–Cambodia, a logistics inquiry on Supply Chain', async ({ page }) => {
  const cta = page.locator('section[aria-labelledby="cta-title"]');
  // HMV Agri Trade: the button names the supply the desk takes (Vietnam & Cambodia), never U.S. sourcing.
  await page.goto('/vi/ecosystem/agri-trade');
  await expect(cta.getByRole('button')).toHaveText('Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia');
  await page.goto('/ecosystem/agri-trade');
  await expect(cta.getByRole('button')).toHaveText('Request Vietnam & Cambodia Agricultural Supply');
  await expect(cta.getByRole('button')).not.toContainText(/U\.S\./);
  await expect(async () => {
    await cta.getByRole('button', { name: 'Request Vietnam & Cambodia Agricultural Supply' }).click();
    await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  // HMV Trade Services keeps its call to action.
  await page.goto('/ecosystem/trade-services');
  await expect(cta.getByRole('button')).toHaveText('Send a sourcing request');

  await page.goto('/corridors/vietnam-cambodia');
  await cta.getByRole('link', { name: 'Request a route assessment' }).click();
  await expect(page).toHaveURL(/\/logistics\/vietnam-cambodia-consolidation#route-assessment$/);
  await expect(page.locator('#route-assessment')).toBeVisible();

  await page.goto('/vi/ecosystem/supply-chain');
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

  // HMV Agri Trade says the same: U.S. sourcing in development, no U.S. request taken through the website.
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

test('no horizontal overflow on the pages, from a 320 px phone to the desktop', async ({ page }) => {
  for (const width of [320, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const key of ['/ecosystem', '/vi/ecosystem/supply-chain', '/ecosystem/supply-chain/commerce-cargo', '/vi/corridors', '/corridors/us-vietnam', '/ecosystem/agri-trade', '/vi/ecosystem/agri-trade']) {
      await page.goto(key);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${key} ${width}px`).toBeLessThanOrEqual(0);
    }
  }
});
