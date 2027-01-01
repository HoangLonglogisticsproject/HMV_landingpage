// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The season's campaign on the homepage (src/features/gift-parcels/HomeEvent.jsx), on viewports of its own: understood at once by a
 * first-time visitor, one step from the request, with HMV's own hero right after it; and gone when the season is over, without a gap.
 * The homepage is made ahead with the real clock, so once the season is over there is no event to test: home.spec.js has the page then.
 * The country and the family's link lead to the page of parcels both ways, which this build may show (src/next/pageOpen.ts); where it is closed they
 * lead to the gift page's form (tests/unit/features/gift-parcels/HomeEvent.test.js).
 */
const LANGS = [
  { path: '/', title: 'A gift of Tết, a little closer.', gifts: '/send-gifts-from-vietnam', text: 'the US, the UK, Australia, Canada and many other countries', choose: 'Choose a country', japan: 'Japan', otherJapan: 'Nhật Bản', send: 'Send a Tết gift', status: 'Ask about a parcel', quote: 'Get a freight quotation', family: 'Living abroad? Ask your family to send', go: 'Describe the parcel', home: 'To Vietnam', poland: 'Poland', otherPoland: 'Ba Lan', parcels: '/international-parcels', other: '/vi/gui-hang-quoc-te', menu: 'Tiếng Việt' },
  { path: '/vi', title: 'Gửi Tết Việt, gần nhau hơn.', gifts: '/vi/gui-qua-tu-viet-nam', text: 'Mỹ, Anh, Úc, Canada và nhiều nước khác', choose: 'Chọn nước nhận', japan: 'Nhật Bản', otherJapan: 'Japan', send: 'Gửi quà Tết', status: 'Hỏi tình trạng kiện', quote: 'Nhận báo giá vận chuyển', family: 'Bạn ở nước ngoài? Nhờ người thân gửi', go: 'Khai kiện hàng', home: 'Gửi về Việt Nam', poland: 'Ba Lan', otherPoland: 'Poland', parcels: '/vi/gui-hang-quoc-te', other: '/international-parcels', menu: 'English' },
];
const TET = Date.parse('2027-02-06T00:00:00+07:00');
const strip = page => page.locator('[data-home-event]');
const h1 = page => page.locator('h1');
/** In the page of parcels both ways: the direction, and a country by its name. */
const way = (page, id) => page.locator(`input[name=parcel-way][value=${id}]`);
const country = (page, name) => page.getByRole('radio', { name, exact: true });
const NINE = ['US', 'GB', 'AU', 'CA', 'KR', 'JP', 'SG', 'DE', 'FR'];
const NO_TERMS = { cutoff: null, regular: false, waitlist: false, advice: true };
const each = value => Object.fromEntries(NINE.map(id => [id, value]));
/** What the site answers of the lanes: by default a lane that takes parcels for Tết until its eve. */
const say = (page, over = {}) => page.route('**/api/gift-lanes', async route => {
  const now = await page.evaluate(() => Date.now());
  await route.fulfill({ json: { now, event: NINE, season: true, until: TET, invites: { US: TET }, taking: true, elsewhere: 'check', changesAt: TET, ...over, lanes: { ...each('pending'), US: 'season', ...over.lanes }, terms: { ...each(NO_TERMS), US: { ...NO_TERMS, cutoff: '2027-01-20T17:00:00+07:00' }, ...over.terms } } });
});

test.beforeEach(async ({ page }) => {
  const html = await (await page.request.get('/vi')).text();
  test.skip(!html.includes('data-home-event'), 'the season is over: the homepage has no event');
});

for (const l of LANGS) {
  test(`${l.path}: the headline, the clock, a way in for the sender and a freight quotation are on the first screen; HMV's own hero follows at once`, async ({ page }) => {
    for (const [width, height] of [[320, 640], [360, 740], [390, 844], [430, 932], [768, 1024], [1366, 768], [1920, 1080]]) {
      await page.setViewportSize({ width, height });
      await page.goto(l.path);
      await page.evaluate(() => document.fonts.ready.then(() => null));
      const at = `${width}×${height}`;
      await expect(strip(page).locator('#home-event-title'), at).toContainText(l.title);
      await expect(strip(page).locator('#home-event-title'), at).toBeInViewport({ ratio: 1 });
      await expect(strip(page).getByRole('timer'), at).toBeInViewport({ ratio: 1 });
      // A phone has the way to the countries there, and the question about a parcel under them.
      await expect(strip(page).getByText(l.text), at).toBeInViewport({ ratio: 1 });
      for (const name of [l.send, width < 1024 ? l.choose : l.status, l.quote]) await expect(strip(page).getByRole('link', { name }), `${at} ${name}`).toBeInViewport({ ratio: 1 });
      await expect(strip(page).locator('img[fetchpriority=high]'), at).toBeInViewport();
      const [box, title] = await Promise.all([strip(page), h1(page)].map(part => part.boundingBox()));
      expect((title?.y ?? 0) - ((box?.y ?? 0) + (box?.height ?? 0)), `${at}: nothing between the two`).toBeLessThan(260);
      // One heading of the first level, the parent brand's: the campaign takes none.
      await expect(h1(page), at).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), at).toBe(0);
    }
  });

  test(`${l.path}: the country chosen there is chosen in the form, from Vietnam unless they say otherwise, and the other language keeps it`, async ({ page }) => {
    await page.goto(l.path, { waitUntil: 'networkidle' });
    const go = strip(page).locator('a[href*="home_destination"]');
    await expect(go).toHaveText(l.go);
    const to = page.locator('#home-destination');
    await to.click();
    await expect(strip(page).getByRole('listbox')).toBeVisible();
    await to.pressSequentially('ba lan');
    await page.keyboard.press('Enter');
    await expect(to).toHaveValue(l.poland);
    await go.click();
    await page.waitForURL(url => url.pathname === l.parcels);
    expect(new URL(page.url()).search).toBe('?from=home_destination&to=pl');
    await expect(way(page, 'out')).toBeChecked();
    await expect(page.locator('#parcel-other')).toHaveValue(l.poland);
    await page.locator('#parcel-i0-name').fill('Test scarf');
    await page.locator('button.hmv-lang-trigger:visible').first().click();
    await page.getByRole('menuitem', { name: l.menu }).click();
    await page.waitForURL(url => url.pathname === l.other);
    await expect(page.locator('#parcel-i0-name')).toHaveValue('Test scarf');
    await expect(page.locator('#parcel-other')).toHaveValue(l.otherPoland);
  });

  test(`${l.path}: a parcel to Vietnam is said there, before the country: the page opens the other way round, and the link's own name stays`, async ({ page }) => {
    await page.goto(l.path, { waitUntil: 'networkidle' });
    await strip(page).getByRole('radio', { name: l.home }).check({ force: true });
    await strip(page).getByRole('button', { name: l.japan }).click();
    // The family's link is of a parcel from Vietnam.
    await expect(strip(page).getByRole('link', { name: l.family })).toHaveCount(0);
    await strip(page).locator('a[href*="home_destination"]').click();
    await page.waitForURL(url => url.pathname === l.parcels);
    expect(new URL(page.url()).search).toBe('?from=home_destination&way=in&to=jp');
    await expect(way(page, 'in')).toBeChecked();
    await expect(country(page, l.japan)).toBeChecked();
  });

  test(`${l.path}: someone abroad asks their family: the link says who they are, the parcel leaves from Vietnam, the country is theirs to say`, async ({ page }) => {
    await page.goto(l.path, { waitUntil: 'networkidle' });
    await strip(page).getByRole('link', { name: l.family }).click();
    await page.waitForURL(url => url.pathname === l.parcels);
    // What the page makes of it, at the order: parcels.local-build.spec.js.
    expect(new URL(page.url()).search).toBe('?from=home_family&as=family');
    await expect(way(page, 'out')).toBeChecked();
    await expect(page.locator('input[name=parcel-country]:checked')).toHaveCount(0);
  });

  test(`${l.path}: a country chosen, then “ask your family”: the form keeps both; back on the homepage the choice is there, for the gift page too`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(l.path, { waitUntil: 'networkidle' });
    await strip(page).getByRole('link', { name: l.choose }).click();
    await strip(page).getByRole('button', { name: l.japan }).click();
    await strip(page).getByRole('link', { name: l.family }).click();
    await page.waitForURL(url => url.pathname === l.parcels);
    expect(new URL(page.url()).search).toBe('?from=home_family&to=jp&as=family');
    await expect(country(page, l.japan)).toBeChecked();
    const to = page.locator('#inquiry-to');
    // Back on the homepage the choice is there; the red button takes it along as well.
    await page.goBack();
    await expect(page.locator('#home-destination')).toHaveValue(l.japan);
    await strip(page).getByRole('link', { name: l.send }).click();
    await page.waitForURL(url => url.pathname === l.gifts && url.searchParams.get('to') === 'jp');
    await expect(to).toHaveValue(l.japan);
    // Changed in the form: kept when another page is opened and left again.
    await to.click();
    await to.fill('austra');
    await page.keyboard.press('Enter');
    const australia = await to.inputValue();
    await page.locator('main a[href*="tinh-trang"], main a[href*="parcel-status"], footer a[href*="privacy"]').first().click();
    await page.waitForURL(url => url.pathname !== l.gifts);
    await page.goBack();
    await expect(to).toHaveValue(australia);
    const heard = await page.evaluate(() => /** @type {any} */ (window).dataLayer.filter(({ event }) => event === 'destination_select').map(({ destination }) => destination));
    expect(heard).toEqual(['jp', 'au']);
  });
}

test('the country suggested to everybody is reported as nobody’s choice', async ({ page }) => {
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await strip(page).locator('a[href*="home_destination"]').click();
  await expect(country(page, 'Mỹ')).toBeChecked();
  const heard = await page.evaluate(() => /** @type {any} */ (window).dataLayer);
  expect(heard.filter(({ event }) => event === 'destination_select')).toEqual([]);
  expect(heard.find(({ event }) => event === 'campaign_click')).not.toHaveProperty('destination');
});

test('by keyboard: the skip link and the header first, then the campaign, then the hero; each one is seen when it is focused', async ({ page }) => {
  await page.goto('/vi', { waitUntil: 'networkidle' });
  const order = [];
  for (let i = 0; i < 60 && !order.includes('hero'); i += 1) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => {
      const at = document.activeElement;
      const outlined = at && (getComputedStyle(at).outlineStyle !== 'none' || getComputedStyle(at).boxShadow !== 'none');
      const place = at?.closest('[data-home-event]') ? 'event' : at?.closest('section[aria-labelledby="page-title"]') ? 'hero' : 'header';
      return outlined ? place : `${place}, not seen`;
    }));
  }
  // Three links, the direction, the field, its way on, nine destinations and the family's link.
  expect(order.filter(place => place === 'event')).toHaveLength(16);
  expect(order.at(-1)).toBe('hero');
  expect(order.indexOf('event')).toBe(order.length - 17);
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
  await expect(strip(page)).toContainText('Mỹ 17:00 18/1 · Canada 17:00 20/1');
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
  await say(page, { season: false, until: null, invites: {}, lanes: each('late') });
  await page.goto('/vi', { waitUntil: 'networkidle' });
  await expect(strip(page)).toContainText('Gửi quà quốc tế');
  await expect(strip(page)).toContainText('Kiện gửi từ nay có thể đến sau Tết.');
  await expect(strip(page)).toContainText(/7 ngày 15:00:00/);
  await expect(strip(page)).not.toContainText(/Hạn giao kiện:|Gửi quà Tết|Gửi Tết Việt/);
});

test('HMV ends the event early, or operations stop every country: gone for the next visitor, and for an open tab when they come back to it', async ({ page }) => {
  await say(page);
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(strip(page)).toBeVisible();
  await page.unroute('**/api/gift-lanes');
  await say(page, { event: null, season: false, until: null, invites: {}, lanes: each('closed') });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(strip(page)).toBeHidden();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(strip(page)).toBeHidden();
  await expect(page.getByRole('link', { name: 'Explore our brands' })).toBeInViewport({ ratio: 1 });
});
