// @ts-check
import { test, expect } from '../support/e2e.js';
import { articles } from '../../src/data/articles/articles.js';
import { PAGES, PRODUCT_PATHS } from '../../src/i18n/routes.js';

/**
 * Image fidelity (architecture §11): on every page and in every lightbox, at a desktop DPR 2 and a phone DPR 3, each
 * image's aspect ratio is kept, the browser gets enough pixels for its painted size, and the source file has them.
 * Not a pixel comparison: re-encoding changes pixels on purpose (scripts/image-fidelity.mjs reviews the quality).
 * One exception: a hero photograph behind text (PhotoHero) on a phone needs 1.6 pixels per CSS pixel, not 3. It is the
 * largest element of its page, and the file for a 3x screen made that page 1.4 s slower to appear on Slow 4G.
 */
const HERO_PHONE_DENSITY = 1.6;
const TARGETS = [
  { name: 'desktop', viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 },
  { name: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 },
];
const KEYS = [...PAGES, ...PRODUCT_PATHS, ...articles.map(a => `/blog/${a.slug.en}`)];
const LIGHTBOXES = [
  { path: '/activities', triggers: '.activity-grid .activity-photo', img: '.photo-dialog img', close: 'Escape' },
  { path: '/packaging-logistics', triggers: '.pack-card-media, .stage-media', img: '[role="dialog"] img', close: '[data-slot="dialog-close"]' },
];
// Served at the full resolution of the photograph HMV supplied (checked against the originals in commit f10daaa),
// which is smaller than their largest painted size × DPR: a sharper version needs a larger original, not an export.
// Each is listed, with its sizes, in docs/architecture/IMAGE_ASSET_DEBT.md; remove it from both when it is replaced.
const ORIGINAL_LIMITED = new Set(['car.webp', 'cassava-bulk-stock.webp', 'cassava-container-loading.webp', 'container1.webp',
  'dried-cassava-chips.webp', 'dried-cassava-chips-detail.webp', 'factory-visit.webp', 'farm-team.webp',
  'forest-team.webp', 'fruitFarm.webp', 'fruitWeighing.webp', 'grower-visit.webp', 'material-discussion.webp',
  'passion-fruit-cut.webp', 'tapioca-starch-reference.webp',
  'team-gathering.webp', 'tet-family.webp', 'visitfactory.webp',
  // The heroes of the homepage and of HMV Global Logistics, two activity photographs opened full size, and the official logo at the
  // centre of Our Ecosystems.
  'hmv-macro-ocean.webp', 'logis3.webp', 'logis2.webp', 'visit.webp', 'logohmv.webp',
  // The golden passion fruit images (src/assets/passion-fruit/production/, derived by scripts/passion-fruit-images.mjs): the sources
  // are 1086 to 1448 px wide edited images and 960 to 1280 px photographs, the crops smaller still.
  'golden-fruit-scene.webp', 'golden-fruit-display.webp', 'golden-fruit-on-tree.webp', 'golden-fruit-pile.webp',
  'golden-fruit-halved.webp', 'golden-fruit-cluster.webp', 'fruit-protective-nets.webp', 'carton-twelve-compartments.webp',
  'neutral-packaging-cartons.webp', 'neutral-carton-fruit.webp', 'vine-green-fruit.webp', 'manual-sorting.webp', 'orchard-trellis.webp',
  // V2 Foodservice hero: a 1086 px portrait painted about 620 px wide at DPR 2 (the supplied size, never enlarged).
  'foodservice-hero.webp']);

/** @param {import('@playwright/test').Locator} images */
async function measure(images) {
  return images.evaluateAll(async els => {
    const load = src => new Promise(done => { const i = new Image(); i.onload = () => done([i.naturalWidth, i.naturalHeight]); i.onerror = () => done([0, 0]); i.src = src; });
    return Promise.all(els.map(async el => {
      el.loading = 'eager';
      await el.decode().catch(() => {});
      const box = el.getBoundingClientRect();
      const url = new URL(el.currentSrc || el.src, location.href);
      const source = url.pathname === '/_next/image' ? url.searchParams.get('url') : url.pathname;
      const [srcW, srcH] = await load(source);
      // naturalWidth of a srcset candidate is corrected for its density (CSS px); the optimizer's `w` is the pixel
      // width requested, and it never enlarges the source.
      const requested = Number(url.searchParams.get('w')) || el.naturalWidth;
      return { file: source.split('/').pop().replace(/\.[0-9a-z_-]{8,}\./i, '.'), natural: [el.naturalWidth, el.naturalHeight], fit: getComputedStyle(el).objectFit,
        boxW: box.width, boxH: box.height, px: Math.min(requested, srcW),
        srcW, srcH, svg: /\.svg$/.test(source), hero: el.className.includes('photoFade') };
    }));
  });
}

function check(m, dpr, where) {
  if (m.svg || !m.boxW || !m.boxH) return;
  const ratio = m.srcW / m.srcH;
  const label = `${where}: ${m.file}`;
  // Within 1%, or the one pixel a thumbnail's size is rounded by.
  const [w, h] = m.natural;
  expect.soft(Math.abs(w / h - ratio) / ratio, `${label} delivered ratio`).toBeLessThan(Math.max(0.01, 1.1 / Math.min(w, h)));
  if (m.fit === 'fill') expect.soft(Math.abs(m.boxW / m.boxH - ratio) / ratio, `${label} stretched`).toBeLessThan(0.015);
  // CSS pixels of the source that end up painted: cover crops one dimension, contain letterboxes.
  const painted = m.fit === 'cover' ? Math.max(m.boxW, m.boxH * ratio) : m.fit === 'contain' ? Math.min(m.boxW, m.boxH * ratio) : m.boxW;
  const need = Math.ceil(painted * (m.hero && dpr === 3 ? HERO_PHONE_DENSITY : dpr) * 0.95);
  expect.soft(m.px, `${label} delivered ${m.px}px of ${need} needed (source ${m.srcW})`).toBeGreaterThanOrEqual(Math.min(need, m.srcW));
  if (!ORIGINAL_LIMITED.has(m.file)) expect.soft(m.srcW, `${label} source ${m.srcW}px, ${need} needed`).toBeGreaterThanOrEqual(need);
}

for (const target of TARGETS) {
  test(`images on every page keep their ratio and resolution, ${target.name}`, async ({ browser, baseURL }) => {
    test.setTimeout(180_000);
    const page = await browser.newPage({ viewport: target.viewport, deviceScaleFactor: target.deviceScaleFactor, baseURL });
    for (const key of KEYS) {
      await page.goto(key, { waitUntil: 'networkidle' });
      const images = await measure(page.locator('img'));
      // Every page has the logo in its header and in its footer.
      expect(images.length, `${key} images`).toBeGreaterThan(1);
      for (const m of images) check(m, target.deviceScaleFactor, key);
    }
    await page.close();
  });

  test(`lightbox images keep their ratio and resolution, ${target.name}`, async ({ browser, baseURL }) => {
    test.setTimeout(180_000);
    const page = await browser.newPage({ viewport: target.viewport, deviceScaleFactor: target.deviceScaleFactor, baseURL });
    for (const box of LIGHTBOXES) {
      await page.goto(box.path, { waitUntil: 'networkidle' });
      const triggers = page.locator(box.triggers);
      for (let i = 0; i < await triggers.count(); i++) {
        const img = page.locator(box.img).first();
        // A click before hydration does nothing: retry, unless the lightbox is open and its photograph still loading.
        await expect(async () => {
          if (!(await page.getByRole('dialog').count())) await triggers.nth(i).click();
          await expect(img).toBeVisible({ timeout: 2_000 });
        }).toPass({ timeout: 15_000 });
        for (const m of await measure(img)) check(m, target.deviceScaleFactor, `${box.path} lightbox ${i + 1}`);
        // The whole photograph is on screen, with its close button.
        await expect(img).toBeInViewport({ ratio: 1 });
        if (box.close === 'Escape') await page.keyboard.press('Escape');
        else await page.locator(box.close).first().dispatchEvent('click');
        await expect(img).toBeHidden();
      }
    }
    await page.close();
  });
}
