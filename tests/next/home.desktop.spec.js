// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The homepage hero (collected only by the chromium-desktop project; the phone tests open their own viewports): the parent
 * brand, its statement and both ways on are whole on the first screen, beside the photograph; the photograph is the page's
 * one eager image and its LCP element; and every kind of phone downloads its 640 px file, whatever its density (PhotoHero).
 * In season the gift campaign stands above it (home.event.desktop.spec.js), and leads: its photograph is then the eager one.
 */
const hero = page => page.locator('section[aria-labelledby="page-title"]');

for (const [path, first, second] of [['/', 'Explore our brands', 'About HMV Global'], ['/vi', 'Khám phá các thương hiệu', 'Về HMV Global']]) {
  test(`${path}: the first screen has the brand, its statement and both links; the photograph is beside the text, never under it`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    // As for the rest of the year.
    await page.addStyleTag({ content: '[data-home-event] { display: none }' });
    await expect(hero(page).locator('h1')).toBeInViewport({ ratio: 1 });
    for (const name of [first, second]) await expect(hero(page).getByRole('link', { name })).toBeInViewport({ ratio: 1 });
    // The text column is on the pale sky: at its right edge the photograph is still faded.
    const [text, photo] = await Promise.all([hero(page).locator('h1').boundingBox(), hero(page).locator('img').boundingBox()]);
    expect(text && photo && text.x).toBeLessThan(photo?.x ?? 0);
    expect(photo?.width).toBeGreaterThan(1280 * 0.6);
  });
}

test('the first photograph is the one eager image of the page, asked for first, and the LCP element', async ({ page }) => {
  await page.goto('/', { waitUntil: 'networkidle' });
  const lead = page.locator('main section').first();
  const photo = lead.locator('img');
  await expect(photo).toHaveCount(1);
  await expect(photo).toHaveAttribute('fetchpriority', 'high');
  await expect(page.locator('main img[loading="eager"]')).toHaveCount(1);
  const lcp = await page.evaluate(() => new Promise(resolve => {
    new PerformanceObserver(list => {
      const last = /** @type {any} */ (list.getEntries().at(-1));
      resolve(last.element?.closest('section')?.getAttribute('aria-labelledby') ?? '');
    }).observe({ type: 'largest-contentful-paint', buffered: true });
  }));
  expect(lcp).toBe(await lead.getAttribute('aria-labelledby'));
});

test('a browser never keeps the homepage for its next visit, whoever serves it', async ({ request }) => {
  for (const path of ['/', '/vi']) expect((await request.get(path)).headers()['cache-control'], path).toBe('public, max-age=0, must-revalidate');
});

for (const [width, height, dpr] of [[360, 640, 2], [375, 667, 2], [390, 844, 3], [412, 823, 1.75], [430, 932, 2.6]]) {
  test(`phone ${width}×${height} at DPR ${dpr}: it downloads the 640 px file of the hero photograph`, async ({ browser, baseURL }) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, baseURL });
    await page.goto('/', { waitUntil: 'networkidle' });
    const photo = await hero(page).locator('img').evaluate(img => {
      const el = /** @type {HTMLImageElement} */ (img);
      const b = el.getBoundingClientRect();
      const ratio = el.naturalWidth / el.naturalHeight;
      return { w: Number(new URL(el.currentSrc).searchParams.get('w')), painted: Math.max(b.width, b.height * ratio) };
    });
    expect(photo.w).toBe(640);
    expect(photo.w / photo.painted).toBeGreaterThan(1.4);
    await page.close();
  });
}
