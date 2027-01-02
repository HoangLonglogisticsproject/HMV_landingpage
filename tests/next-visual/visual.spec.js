// @ts-check
import path from 'node:path';
import { test, expect } from '../support/e2e.js';
import { articles } from '../../src/data/articles/articles.js';
import { SEASON } from '../../src/data/logistics/giftSeason.js';
import { LOCALES, PAGES, PAGE_LOCALES, SCOPED_CONTENT_PAGES, localizePath } from '../../src/i18n/routes.js';

/**
 * D-14 visual baselines: screenshots of the Next.js build, taken before the image and font work of PR-08 and compared
 * on every CI run (playwright.next-visual.config.js). Every page, plus a product with the generic page, the buyer product pages (golden passion fruit's three buyer segments, dried cassava chips) and the two newest articles (the China market update with its share table, and a buyer guide), plus the FOB/CIF guide (an editorial illustration shown whole) and the supplier quotation guide (an editorial illustration and its hypothetical comparison table):
 * - the full page in both languages (Vietnamese text exercises the fonts' coverage), images masked: layout, image boxes
 *   and text, at a fraction of the size of photographs;
 * - the first viewport in English with its images, the hero (LCP) image included;
 * - the page-scoped Simplified Chinese and Korean pages and the standalone Korean market page, first viewport and full
 *   page (their CJK and Hangul text in the image's system fonts);
 * - the cassava supply-evidence preview, open; the page-scoped header's language menu, open on the Korean page;
 * - the site header's Our Services in both languages, open, then with the pages of AgriTrade;
 * - a parcel of an individual, from Vietnam and to it, in the ten states a customer meets it, in both languages.
 * Stabilized, not masked: the year of the copyright line, reduced motion (the site's CSS then stops every animation and transition), every image loaded and decoded, every declared web font face loaded.
 * The homepage is taken as it is for the rest of the year, without the season's campaign; the campaign has pictures of its own, on a day of
 * the season (below). What it does is in tests/next/home.event.desktop.spec.js.
 * The gift parcel page follows the calendar, so it is taken as on one day of the season (`?at=`, which a review copy accepts).
 * Google Fonts serves different builds of the same font by user agent, region and day (CI got a different Poppins build
 * than the image that rendered the baselines), so the pages get the CSS and font files in fonts/, captured in that
 * image. Plus Jakarta Sans and Poppins are under the SIL Open Font License. Lora, the campaign's second line, is named in css2.css by its
 * versioned address and comes from Google. Once the site self-hosts its fonts (D-20),
 * these routes match nothing and fonts/ can go.
 */
const KEYS = [...PAGES, '/products/bananas', '/products/passion-fruit', '/products/passion-fruit/foodservice', '/products/passion-fruit/retail', '/products/dried-cassava-chips', ...articles.slice(0, 2).map(a => `/blog/${a.slug.en}`), '/blog/fob-vs-cif-buyer-guide', '/blog/comparing-agricultural-supplier-quotations'];
const ON_A_DAY = { '/send-gifts-from-vietnam': '?at=2027-01-10T09:00' };
const FONTS = path.join(import.meta.dirname, 'fonts');

test.beforeEach(async ({ page }) => {
  await page.route(/^https:\/\/fonts\.googleapis\.com\/css2\?/, route =>
    route.fulfill({ path: path.join(FONTS, 'css2.css'), contentType: 'text/css; charset=utf-8' }));
  await page.route(/^https:\/\/fonts\.gstatic\.com\/s\/(?!lora\/)/, route =>
    route.fulfill({
      path: path.join(FONTS, new URL(route.request().url()).pathname),
      contentType: 'font/woff2',
      headers: { 'access-control-allow-origin': '*' },
    }));
});

async function settle(page, campaign = false) {
  await page.evaluate(async shown => {
    // The copyright line names the current year (tests/next/site.spec.js): written as in the baselines, or every picture would change each 1 January.
    // Its elements carry suppressHydrationWarning, so React keeps what is written here even when it starts after this.
    for (const line of document.querySelectorAll('footer :is(span, p)')) {
      if (line.textContent?.startsWith('© ')) for (const text of line.childNodes) if (/^\d{4}$/.test(text.nodeValue ?? '')) text.nodeValue = '2026';
    }
    if (!shown) for (const event of document.querySelectorAll('[data-home-event]')) /** @type {HTMLElement} */ (event).hidden = true;
    for (const img of document.images) img.loading = 'eager';
    await Promise.all([...document.images].map(img => img.decode().catch(() => {})));
    // Every declared face, not only those already requested: `fonts.ready` does not wait for a face that text
    // requests later.
    await Promise.all([...document.fonts].map(face => face.load().catch(() => {})));
    await document.fonts.ready;
  }, campaign);
}

/** The full page, every image masked. A photograph behind text (PhotoHero) is hidden instead: a mask would cover the text. */
async function expectFullPage(page, name) {
  await page.addStyleTag({ content: '[class*="photoFade"] { visibility: hidden }' });
  await expect(page, 'full page').toHaveScreenshot(name, { fullPage: true, mask: [page.locator('img:visible')] });
}

for (const lang of LOCALES) {
  for (const key of KEYS) {
    test(`${lang} ${key}`, async ({ page }) => {
      await page.goto(`${localizePath(key, lang)}${ON_A_DAY[key] ?? ''}`);
      await settle(page);
      const name = `${lang}-${key.slice(1).replaceAll('/', '-') || 'home'}`;
      // Soft: where both differ, one run shows both.
      if (lang === 'en') await expect.soft(page, 'first viewport').toHaveScreenshot(`${name}-viewport.png`);
      await expectFullPage(page, `${name}.png`);
    });
  }
}

const SCOPED_PAGES = [
  ...Object.values(PAGE_LOCALES).flatMap(Object.entries),
  ...SCOPED_CONTENT_PAGES.map(page => [page.locale, page.path]),
];
/** One part of a page, without what stays on the screen while it scrolls and would lie across it. Soft: a test of several pictures takes them all, whichever differ. */
async function expectPart(page, part, name) {
  await page.addStyleTag({ content: '.site-nav, .skip-link, [class*="launcher"] { visibility: hidden !important }' });
  await expect.soft(part).toHaveScreenshot(name);
}

for (const [lang, path] of SCOPED_PAGES) {
  test(`${lang} ${path}`, async ({ page }) => {
    await page.goto(path);
    await settle(page);
    const name = `${lang}${path.replaceAll('/', '-')}`;
    await expect(page, 'first viewport').toHaveScreenshot(`${name}-viewport.png`);
    await expectFullPage(page, `${name}.png`);
  });
}

// The supply-evidence preview, open on the container photograph: backdrop, the whole photograph, caption, close button.
test('en /products/dried-cassava-chips supply-evidence preview', async ({ page }) => {
  await page.goto('/products/dried-cassava-chips');
  await settle(page);
  await page.locator('#supply-evidence .supply-evidence-frame').nth(1).click();
  await expect(page.getByRole('dialog').locator('img')).toBeVisible();
  await settle(page);
  await expect(page, 'preview').toHaveScreenshot('en-products-dried-cassava-chips-supply-evidence-preview.png');
});

// The language menu of the page-scoped header, open on the Korean page: the four languages, Korean checked.
test('ko /ko/tapioca-chips language menu', async ({ page }) => {
  await page.goto('/ko/tapioca-chips');
  await settle(page);
  await page.locator('header button.hmv-lang-trigger').click();
  await expect(page.getByRole('menu')).toBeVisible();
  await settle(page);
  await expect(page, 'menu').toHaveScreenshot('ko-ko-tapioca-chips-language-menu.png');
});

// Our Services: the four brands, then AgriTrade's pages beside them (desktop) or below its name (the phone's drawer).
for (const lang of LOCALES) {
  test(`${lang} Our Services menu`, async ({ page }) => {
    await page.goto(localizePath('/', lang));
    await settle(page);
    const nav = page.locator('.site-nav');
    if (await nav.locator('.mobile-toggle').isVisible()) await nav.locator('.mobile-toggle').click();
    await nav.locator('.nav-toggle').click();
    const agriTrade = page.locator('.nav-item[aria-expanded]:visible').filter({ hasText: 'AgriTrade' });
    await expect(agriTrade).toHaveText('AgriTrade');
    await settle(page);
    await expect(page, 'the brands').toHaveScreenshot(`${lang}-menu-services.png`);
    await agriTrade.click();
    await expect(page.locator('.nav-group:visible')).not.toHaveCount(0);
    await expect(page, 'the pages of AgriTrade').toHaveScreenshot(`${lang}-menu-agritrade.png`);
  });
}

// The season's campaign on the homepage, on a clock of its own and with the lanes' answer written here, so a picture means the same on any
// day of the season. The homepage is made ahead with the real clock: once the season is over it has no campaign, and no picture to take.
const TET = Date.parse(SEASON.endsAt);
const inSeason = SEASON.on && Date.now() < TET;
const NINE = ['US', 'GB', 'AU', 'CA', 'KR', 'JP', 'SG', 'DE', 'FR'];
const HANDOVER = '2027-01-20T17:00:00+07:00';
const each = value => Object.fromEntries(NINE.map(id => [id, value]));
const NO_TERMS = { cutoff: null, regular: false, waitlist: false, advice: true };
const ANSWER = { event: NINE, season: true, until: TET, invites: {}, taking: true, elsewhere: 'check', lanes: each('pending'), terms: each(NO_TERMS), changesAt: TET };
const STATES = {
  'no-schedule': ['2027-01-10T09:00:00+07:00', {}],
  'to-vietnam': ['2027-01-10T09:00:00+07:00', {}],
  'us-confirmed': ['2027-01-10T09:00:00+07:00', { until: Date.parse(HANDOVER), invites: { US: Date.parse(HANDOVER) }, lanes: { ...ANSWER.lanes, US: 'season' }, terms: { ...ANSWER.terms, US: { ...NO_TERMS, cutoff: HANDOVER } } }],
  late: ['2027-01-29T09:00:00+07:00', { season: false, until: null, lanes: each('late') }],
  'after-tet': ['2027-02-06T00:00:01+07:00', { event: null, season: false, until: null }],
  stopped: ['2027-01-10T09:00:00+07:00', { event: null, season: false, until: null, elsewhere: 'closed', lanes: each('closed') }],
};
for (const lang of LOCALES) {
  for (const [state, [at, over]] of Object.entries(inSeason ? STATES : {})) {
    test(`${lang} campaign ${state}`, async ({ page }) => {
      const now = Date.parse(at);
      const home = localizePath('/', lang);
      await page.clock.setFixedTime(now);
      // To Vietnam HMV has confirmed no lane; the campaign, and everything stopped by hand, are of both directions.
      const inbound = { ...ANSWER, terms: each({ ...NO_TERMS, listed: true, supplied: false }), ...(over.event === null && over) };
      await page.route('**/api/gift-lanes', route => route.fulfill({ json: { now, ...ANSWER, ...over, inbound } }));
      const answered = page.waitForResponse('**/api/gift-lanes');
      await page.goto(home);
      await answered;
      const event = page.locator('[data-home-event]');
      if (over.event === null) {
        // Gone by itself: the homepage of the rest of the year, to the pixel, in the baseline it already has.
        await expect(event).toBeHidden();
        await settle(page, true);
        await expectFullPage(page, `${lang}-home.png`);
      } else {
        await expect(event).toHaveAttribute('data-phase', state === 'late' ? 'after' : 'season');
        if (state === 'to-vietnam') {
          await event.locator('label').filter({ has: page.locator('input[name=home-way][value=in]') }).click();
          await event.locator('button').filter({ hasText: /^(Japan|Nhật Bản)$/ }).click();
        }
        await settle(page, true);
        await expectPart(page, event, `${lang}-campaign-${state}.png`);
      }
    });
  }

  // The nine destinations, with their photographs, which the page's own picture masks.
  test(`${lang} express destinations`, async ({ page }) => {
    await page.goto(`${localizePath('/send-gifts-from-vietnam', lang)}${ON_A_DAY['/send-gifts-from-vietnam']}`);
    await settle(page);
    const destinations = page.locator('#countries');
    await expect(destinations).toBeVisible();
    await expectPart(page, destinations, `${lang}-express-destinations.png`);
  });
}

// A parcel of an individual, both ways, on one day of the season and one after it (`?at=`). The server of this build answers as a review copy's
// does: example prices, and registrations in its own memory. Their code, key and time, new each time, are written over.
test.describe('a parcel both ways', () => {
  test.use({ simulated: ['/api/parcel-registration'] });
  const SAY = {
    en: { item: 'Silk scarf', worth: '1,500,000', kg: '2.4', next: 'Continue', register: 'Register this parcel', weigh: 'Weigh it' },
    vi: { item: 'Khăn lụa', worth: '1.500.000', kg: '2,4', next: 'Tiếp tục', register: 'Đăng ký gửi kiện', weigh: 'Cân thử' },
  };
  const SEASONAL = 'at=2027-01-10T09:00';
  const open = (page, lang, query) => page.goto(`${localizePath('/international-parcels', lang)}?${query}`, { waitUntil: 'networkidle' });
  const press = (page, name) => page.getByRole('button', { name, exact: true }).click();
  const fill = async (page, form, values) => { for (const [id, value] of Object.entries(values)) await page.locator(`#${form}-${id}`).fill(value); };
  /** A place by its name, and the first of those that answer to it. */
  const pick = async (page, id, name) => {
    await page.locator(`#parcel-${id}`).fill(name);
    await page.locator(`#parcel-${id}`).press('ArrowDown');
    await page.locator(`#parcel-${id}`).press('Enter');
  };
  /** A gift of clothing, 2 kg in a box of 30 × 20 × 20 cm. */
  async function describeParcel(page, lang, places) {
    await places();
    await page.locator('#parcel-i0-kind').selectOption('clothes');
    await page.locator('#parcel-purpose').click();
    await fill(page, 'parcel', { 'i0-name': SAY[lang].item, kg: '2', l: '30', w: '20', h: '20' });
  }
  const toServices = async page => {
    await page.locator('main form button[type=submit]').click();
    await expect(page.locator('[data-quote=loading]')).toHaveCount(0);
    await expect(page.locator('main form button[type=submit]')).toHaveCount(0);
  };
  async function look(page, name) {
    await page.evaluate(() => {
      const code = document.querySelector('[data-code]')?.firstChild;
      if (code) code.nodeValue = 'HMV-P-2027-ABC234';
      for (const time of document.querySelectorAll('[data-registration] time')) time.textContent = '10:00';
      for (const link of /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('section[aria-labelledby=link-title] input'))) link.value = 'https://www.hmv-global.com/#HMV-P-2027-ABC234';
      /** @type {HTMLElement} */ (document.activeElement).blur();
    });
    // What follows the reader is where it belongs in the page: on a phone the total, beside the steps the summary.
    await page.addStyleTag({ content: '[data-bar], [class*="lg:sticky"] { position: static !important }' });
    await settle(page);
    await expectPart(page, page.locator('main'), `${name}.png`);
  }

  for (const lang of LOCALES) {
    const say = SAY[lang];
    const toTheUnitedStates = page => async () => {
      await pick(page, 'vn', 'ho chi minh');
      await page.locator('#parcel-zip').fill('92683');
    };

    test(`${lang} from Vietnam: the parcel, its two prices, its services, the order, the code, and a price that has changed`, async ({ page }) => {
      await open(page, lang, `${SEASONAL}&way=out&to=us&as=sender`);
      await describeParcel(page, lang, toTheUnitedStates(page));
      await look(page, `${lang}-parcel-1-from-vietnam`);
      await toServices(page);
      await expect(page.locator('[data-package]')).toHaveCount(3);
      await look(page, `${lang}-parcel-3-prices`);
      for (const choice of ['[data-package=priority]', '[data-addon=pickup]', '[data-addon=giftWrap]']) await page.locator(choice).click();
      await look(page, `${lang}-parcel-4-services`);
      await press(page, say.next);
      await fill(page, 'order', { name: 'Nguyen Van Test', phone: '+84 900000001', pickupStreet: '12 Test', pickupWard: 'Test', recipientName: 'Tran Thi Test', recipientPhone: '+1 5550100001', street: '1 Example St', town: 'Westminster', amount0: say.worth });
      for (const tick of ['origin', 'agree', 'people', 'goods']) await page.locator(`#order-${tick}`).click();
      await look(page, `${lang}-parcel-6-order`);
      await press(page, say.register);
      await expect(page.locator('[data-registration=REGISTERED_AWAITING_HANDOVER]')).toBeVisible();
      await look(page, `${lang}-parcel-7-code`);
      await fill(page, 'try', { kg: say.kg, l: '30', w: '20', h: '20' });
      await page.locator('#try-fee').selectOption('repack');
      await press(page, say.weigh);
      await expect(page.locator('[data-registration=AWAITING_CUSTOMER_APPROVAL]')).toBeVisible();
      await look(page, `${lang}-parcel-8-price-changed`);
    });

    test(`${lang} to Vietnam: the parcel, and a quotation by hand`, async ({ page }) => {
      await open(page, lang, `${SEASONAL}&way=in&to=jp&as=sender`);
      await describeParcel(page, lang, async () => { for (const [id, name] of [['vn', 'da nang'], ['region', 'tokyo']]) await pick(page, id, name); });
      await look(page, `${lang}-parcel-2-to-vietnam`);
      await toServices(page);
      await expect(page.locator('#why-title')).toBeVisible();
      await look(page, `${lang}-parcel-5-by-hand`);
    });

    test(`${lang} a lane that is stopped`, async ({ page }) => {
      await open(page, lang, `${SEASONAL}&way=out&to=kr&closed=KR`);
      await describeParcel(page, lang, async () => { for (const [id, name] of [['vn', 'ho chi minh'], ['region', 'busan']]) await pick(page, id, name); });
      await page.locator('main form button[type=submit]').click();
      await expect(page.locator('#parcel-country-error')).toBeVisible();
      await look(page, `${lang}-parcel-9-stopped`);
    });

    test(`${lang} after Tết`, async ({ page }) => {
      await open(page, lang, 'at=2027-02-20T09:00&way=out&to=us&as=sender');
      await describeParcel(page, lang, toTheUnitedStates(page));
      await toServices(page);
      await expect(page.locator('[data-addon]')).toHaveCount(2);
      await look(page, `${lang}-parcel-10-after-tet`);
    });
  }
});
