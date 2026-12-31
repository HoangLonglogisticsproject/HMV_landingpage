// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The season's event on the homepage (src/features/gift-parcels/HomeEvent.jsx), on viewports of its own: seen at once by a first-time
 * visitor, one step from the check, beside HMV's own statement and never in place of it; and gone when the season is over, without a gap.
 * The homepage is made ahead with the real clock, so once the season is over there is no event to test: home.spec.js has the page then.
 */
const LANGS = [
  { path: '/', title: /Send Tết gifts abroad/, gifts: '/send-gifts-from-vietnam', sender: 'I’m sending from Vietnam', family: 'My family is sending to me', hero: ['Explore our brands', 'About HMV Global'], other: '/vi/gui-qua-tu-viet-nam', menu: 'Tiếng Việt' },
  { path: '/vi', title: /Gửi quà Tết quốc tế/, gifts: '/vi/gui-qua-tu-viet-nam', sender: 'Tôi gửi từ Việt Nam', family: 'Tôi nhờ người thân gửi', hero: ['Khám phá các thương hiệu', 'Về HMV Global'], other: '/send-gifts-from-vietnam', menu: 'English' },
];
const TET = Date.parse('2027-02-06T00:00:00+07:00');
const strip = page => page.locator('[data-home-event]');
const h1 = page => page.locator('h1');
/** What the site answers of the lanes: by default a lane that takes parcels for Tết until its eve. */
const say = (page, over = {}) => page.route('**/api/gift-lanes', async route => {
  const now = await page.evaluate(() => Date.now());
  await route.fulfill({ json: { now, event: ['US', 'CA'], season: true, until: TET, invites: { US: TET }, taking: true, lanes: { US: 'season', CA: 'pending' }, terms: { US: { cutoff: '2027-01-20T17:00:00+07:00', regular: false, waitlist: false }, CA: { cutoff: null, regular: false, waitlist: false } }, changesAt: TET, ...over } });
});

test.beforeEach(async ({ page }) => {
  const html = await (await page.request.get('/vi')).text();
  test.skip(!html.includes('data-home-event'), 'the season is over: the homepage has no event');
});

for (const l of LANGS) {
  test(`${l.path}: the event, whose clock it is and both ways in are on the first screen, and so are HMV's statement and its two links`, async ({ page }) => {
    for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1366, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto(l.path);
      await page.evaluate(() => document.fonts.ready.then(() => null));
      const at = `${width}×${height}`;
      await expect(strip(page).getByText(l.title), at).toBeInViewport({ ratio: 1 });
      await expect(strip(page).getByRole('timer'), at).toBeInViewport({ ratio: 1 });
      for (const name of [l.sender, l.family]) await expect(strip(page).getByRole('link', { name }), at).toBeInViewport({ ratio: 1 });
      await expect(h1(page), at).toBeInViewport({ ratio: 1 });
      for (const name of l.hero) await expect(page.locator('main').getByRole('link', { name, exact: true }).first(), `${at} ${name}`).toBeInViewport({ ratio: 1 });
      // A strip, not a page of its own: below the header, above the hero, a quarter of the screen at most on the smallest phone.
      const [box, title, header] = await Promise.all([strip(page), h1(page), page.locator('.site-nav')].map(part => part.boundingBox()));
      expect(box && title && box.y + box.height, at).toBeLessThanOrEqual(title?.y ?? 0);
      expect(Math.abs((box?.y ?? 0) - ((header?.y ?? 0) + (header?.height ?? 0))), `${at}: right under the header`).toBeLessThanOrEqual(2);
      expect((box?.height ?? 0) / height, at).toBeLessThanOrEqual(0.25);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), at).toBe(0);
    }
  });

  test(`${l.path}: a deadline for every lane still leaves the event a strip, and the hero its place`, async ({ page }) => {
    const term = { cutoff: '2027-01-20T17:00:00+07:00', regular: false, waitlist: false };
    await say(page, { invites: { US: TET, AU: TET, CA: TET }, lanes: { US: 'season', AU: 'season', CA: 'season' }, terms: { US: term, AU: term, CA: term } });
    for (const [width, height] of [[360, 640], [390, 844], [768, 1024], [1280, 720], [1366, 768], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.goto(l.path);
      await page.evaluate(() => document.fonts.ready.then(() => null));
      await expect(strip(page).getByText(/(17:00.*){2}/), `${width}px`).toBeInViewport({ ratio: 1 });
      expect((await strip(page).boundingBox())?.height ?? 999, `${width}px`).toBeLessThanOrEqual(width < 640 ? 185 : 135);
      await expect(page.locator('main').getByRole('link', { name: l.hero[0], exact: true }).first(), `${width}px`).toBeInViewport({ ratio: 1 });
    }
  });

  test(`${l.path}: one press leads to the check, with who they are already chosen and nothing else assumed; the other language keeps it`, async ({ page }) => {
    await page.goto(l.path, { waitUntil: 'networkidle' });
    await strip(page).getByRole('link', { name: l.family }).click();
    await page.waitForURL(url => url.pathname === l.gifts);
    expect(new URL(page.url()).search).toBe('?from=home&as=family');
    await expect(page.locator('#check h2')).toBeInViewport();
    await expect(page.locator('#gift-role-legend + [role=radiogroup] [aria-checked=true]')).toHaveAttribute('value', 'family');
    await expect(page.locator('#gift-route-legend + [role=radiogroup] [aria-checked=true]')).toHaveCount(0);
    await page.locator('#gift-zip').fill('02108');
    await page.locator('button.hmv-lang-trigger:visible').first().click();
    await page.getByRole('menuitem', { name: l.menu }).click();
    await page.waitForURL(url => url.pathname === l.other);
    await expect(page.locator('#gift-zip')).toHaveValue('02108');
    await expect(page.locator('#gift-role-legend + [role=radiogroup] [aria-checked=true]')).toHaveAttribute('value', 'family');
  });
}

test('by keyboard: the skip link and the header first, then the event’s two links, then the hero’s; each one is seen when it is focused', async ({ page }) => {
  await page.goto('/vi', { waitUntil: 'networkidle' });
  const order = [];
  for (let i = 0; i < 40 && !order.includes('hero'); i += 1) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => {
      const at = document.activeElement;
      const outlined = at && (getComputedStyle(at).outlineStyle !== 'none' || getComputedStyle(at).boxShadow !== 'none');
      const place = at?.closest('[data-home-event]') ? 'event' : at?.closest('section[aria-labelledby="page-title"]') ? 'hero' : 'header';
      return outlined ? place : `${place}, not seen`;
    }));
  }
  expect(order.filter(place => place === 'event')).toHaveLength(2);
  expect(order.at(-1)).toBe('hero');
  expect(order.indexOf('event')).toBe(order.length - 3);
});

test('the same moment for a visitor anywhere: the figures count to midnight in Vietnam', async ({ browser, baseURL }) => {
  const seen = [];
  for (const timezoneId of ['Asia/Ho_Chi_Minh', 'America/Los_Angeles', 'Australia/Sydney', 'America/Toronto']) {
    const context = await browser.newContext({ timezoneId, baseURL });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date('2027-01-10T09:00:00+07:00'));
    await say(page);
    await page.goto('/vi', { waitUntil: 'networkidle' });
    seen.push((await strip(page).innerText()).replaceAll(/\s+/g, ' '));
    await context.close();
  }
  expect(new Set(seen).size).toBe(1);
  expect(seen[0]).toMatch(/26 ngày 15:00:00 đến mùng Một Tết/);
  expect(seen[0]).toMatch(/Giờ Việt Nam\. Hạn giao kiện: Mỹ 17:00 20\/1/);
});

test('a tab left open over New Year’s Eve: at midnight in Vietnam the event goes by itself, and the page closes up as if it had never been there', async ({ page }) => {
  await page.clock.install({ time: new Date(TET - 20_000) });
  await say(page);
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await expect(strip(page)).toBeVisible();
  const below = await h1(page).boundingBox();
  await page.clock.runFor(30_000);
  await expect(strip(page)).toBeHidden();
  const plain = await h1(page).boundingBox();
  expect(plain?.y).toBeLessThan(below?.y ?? 0);
  // Exactly where it is on a page that has no event at all.
  await strip(page).evaluate(el => el.remove());
  expect(await h1(page).boundingBox()).toEqual(plain);
  expect(await page.locator('main').innerText()).not.toMatch(/Tết/);
});

test('two lanes, two last handovers: at the first, an open tab names only the other’s, without asking anybody; nothing is read out by the second', async ({ page }) => {
  const [first, last] = ['2027-01-18T17:00:00+07:00', '2027-01-20T17:00:00+07:00'];
  await page.clock.install({ time: new Date(Date.parse(first) - 10_000) });
  const terms = { US: { cutoff: first, regular: false, waitlist: false }, CA: { cutoff: last, regular: false, waitlist: false } };
  await say(page, { until: Date.parse(last), invites: { US: Date.parse(first), CA: Date.parse(last) }, lanes: { US: 'season', CA: 'season' }, terms });
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await expect(strip(page)).toContainText('Từ Việt Nam đi Mỹ và Canada');
  await expect(strip(page).getByRole('timer')).toHaveAttribute('aria-live', 'off');
  let asked = 0;
  page.on('request', request => { if (request.url().includes('/api/gift-lanes')) asked += 1; });
  await page.clock.runFor(12_000);
  await expect(strip(page)).toContainText('Canada 17:00 20/1');
  await expect(strip(page)).not.toContainText('Mỹ 17:00');
  expect(asked).toBe(0);
});

test('past the last handover: the event stays until Tết, says that a parcel may arrive after it, and names no deadline', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-29T09:00:00+07:00'));
  await say(page, { season: false, until: null, invites: {}, lanes: { US: 'late', CA: 'late' } });
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await expect(strip(page)).toContainText('Gửi quà quốc tế');
  await expect(strip(page)).toContainText('Kiện gửi từ nay có thể đến sau Tết.');
  await expect(strip(page)).toContainText(/Canada7 ngày 15:00:00/);
  await expect(strip(page)).not.toContainText(/Hạn giao kiện|Gửi quà Tết/);
  await expect(strip(page).getByRole('link')).toHaveCount(2);
});

test('HMV ends the event early, or operations stop the last lane: gone for the next visitor, and for an open tab when they come back to it', async ({ page }) => {
  await say(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(strip(page)).toBeVisible();
  await page.unroute('**/api/gift-lanes');
  await say(page, { event: null, season: false, until: null, invites: {}, lanes: { US: 'closed', CA: 'closed' } });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(strip(page)).toBeHidden();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(strip(page)).toBeHidden();
  await expect(page.getByRole('link', { name: 'Explore our brands' })).toBeInViewport({ ratio: 1 });
});
