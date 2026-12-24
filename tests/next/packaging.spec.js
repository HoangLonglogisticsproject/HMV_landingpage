// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * Packaging page layout: what only a browser can measure. The hero's type, the top clearance, the specification strip's
 * columns, the photographs with their zoom icon inside the frame, the alternating stages, the protection points, the
 * closing call to action, and no horizontal scroll from 320 px, in both languages. Tolerances allow the Linux CI fonts to
 * set text a little wider than a developer's machine.
 */
const PAGES = ['/packaging-logistics', '/vi/packaging-logistics'];
const WIDTHS = [320, 390, 768, 1024, 1079, 1080, 1440];

const box = async locator => {
  const b = await locator.boundingBox();
  if (!b) throw new Error('not visible');
  return { ...b, right: b.x + b.width, bottom: b.y + b.height };
};

for (const path of PAGES) {
  test(`${path}: no horizontal scroll from 320 px, and every image is loaded`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
    }
    await page.evaluate(() => { for (const img of document.images) img.loading = 'eager'; });
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.pack-logistics-page img')].every(img => img.complete && img.naturalWidth > 0))).toBe(true);
  });

  test(`${path}: the hero has a real heading hierarchy, and the page does not add its own header clearance`, async ({ page }) => {
    for (const [width, min, max] of [[1440, 40, 52], [1280, 40, 52], [390, 28, 34], [320, 28, 34]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const style = await page.locator('h1').evaluate(el => { const s = getComputedStyle(el); return { size: parseFloat(s.fontSize), weight: Number(s.fontWeight), family: s.fontFamily, line: parseFloat(s.lineHeight) / parseFloat(s.fontSize) }; });
      expect(style.size, `${width}px h1 size`).toBeGreaterThanOrEqual(min);
      expect(style.size, `${width}px h1 size`).toBeLessThanOrEqual(max);
      expect(style.weight).toBeGreaterThanOrEqual(700);
      expect(style.family).toContain('Plus Jakarta Sans');
      expect(style.line).toBeLessThan(1.25);
      // The supporting copy 15–17 px, at a controlled width, and the h1 is larger than every other heading of the page.
      const copy = await page.locator('.pack-hero-section h1 + p').evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), width: el.getBoundingClientRect().width }));
      expect(copy.size).toBeGreaterThanOrEqual(15);
      expect(copy.size).toBeLessThanOrEqual(17.5);
      expect(copy.width).toBeLessThanOrEqual(720);
      const h2 = await page.locator('.pack-standards-section h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(style.size, `${width}px: h1 above h2`).toBeGreaterThan(h2);
      // The breadcrumb trail sits close below the sticky header.
      const [header, trail] = [await box(page.locator('.site-nav')), await box(page.locator('.pack-hero-section nav'))];
      expect(trail.y - header.bottom, `${width}px: top clearance of the hero`).toBeLessThan(48);
    }
  });

  test(`${path}: the four specification items: four columns, two, then one`, async ({ page }) => {
    for (const [width, columns] of [[1440, 4], [1024, 4], [768, 2], [390, 1], [320, 1]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const lefts = await page.locator('.pack-stat-item').evaluateAll(items => [...new Set(items.map(el => Math.round(el.getBoundingClientRect().left)))]);
      expect(lefts.length, `${width}px columns`).toBe(columns);
      // Each item has its value above its description.
      const first = page.locator('.pack-stat-item').first();
      expect((await box(first.locator('strong'))).bottom).toBeLessThanOrEqual((await box(first.locator('span'))).y + 1);
    }
  });

  test(`${path}: a photograph: the zoom icon is inside its frame, the text below it, the cards of a row aligned`, async ({ page }) => {
    for (const [width, columns] of [[320, 1], [390, 1], [768, 2], [1440, 4]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const cards = page.locator('.pack-card');
      await expect(cards).toHaveCount(4);
      const tops = new Set();
      for (let i = 0; i < 4; i++) {
        const card = cards.nth(i);
        const media = await box(card.locator('.pack-card-media'));
        const zoom = await box(card.locator('.pack-zoom-btn'));
        expect(zoom.x).toBeGreaterThanOrEqual(media.x);
        expect(zoom.right).toBeLessThanOrEqual(media.right + 0.5);
        expect(zoom.bottom).toBeLessThanOrEqual(media.bottom + 0.5);
        expect((await box(card.locator('h3'))).y, `${width}px card ${i}`).toBeGreaterThanOrEqual(media.bottom);
        tops.add(Math.round(media.y));
      }
      expect(tops.size, `${width}px rows`).toBe(4 / columns);
    }
  });

  test(`${path}: the three stages, in order: the photograph and the text alternate from 1024 px, one check each`, async ({ page }) => {
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const rows = page.locator('.transport-stage-row');
      await expect(rows).toHaveCount(3);
      for (let i = 0; i < 3; i++) {
        const media = await box(rows.nth(i).locator('.stage-media'));
        const content = await box(rows.nth(i).locator('.stage-content'));
        await expect(rows.nth(i).locator('.stage-content li svg')).toHaveCount(1);
        if (width >= 1024) {
          // The photograph and the text sit side by side; the odd rows swap their sides.
          expect(Math.abs(media.y + media.height / 2 - (content.y + content.height / 2)), `${width}px`).toBeLessThan(Math.max(media.height, content.height) / 2);
          if (i % 2 === 1) expect(content.x, `${width}px stage ${i}: text first`).toBeLessThan(media.x);
          else expect(media.x, `${width}px stage ${i}: photograph first`).toBeLessThan(content.x);
        } else {
          expect(media.y, `${width}px stage ${i}: the photograph, then the text`).toBeLessThan(content.y);
        }
      }
      // A single mark per point: the legacy `li::before` check is not painted beside the icon.
      expect(await page.locator('.stage-checklist li').first().evaluate(el => getComputedStyle(el, '::before').content)).toMatch(/^(none|normal)$/);
    }
  });

  test(`${path}: the closing buttons are apart (12 px), at least 44 px high, inside the band, side by side or stacked`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const band = await box(page.locator('[data-final-cta] [data-band]'));
      const [a, b] = [await box(page.locator('[data-final-cta] a').first()), await box(page.locator('[data-final-cta] a').last())];
      expect(a.height, `${width}px primary`).toBeGreaterThanOrEqual(43.5);
      expect(b.height, `${width}px secondary`).toBeGreaterThanOrEqual(43.5);
      const gap = Math.abs(a.y - b.y) < 4 ? b.x - a.right : b.y - a.bottom;
      expect(gap, `${width}px gap between the buttons`).toBeGreaterThanOrEqual(11.5);
      expect(gap, `${width}px gap between the buttons`).toBeLessThanOrEqual(16.5);
      for (const button of [a, b]) {
        expect(button.x, `${width}px`).toBeGreaterThanOrEqual(band.x);
        expect(button.right, `${width}px`).toBeLessThanOrEqual(band.right + 0.5);
        expect(button.bottom, `${width}px`).toBeLessThanOrEqual(band.bottom);
      }
    }
  });

  test(`${path}: the three protection points: an icon, a heading and a paragraph each, apart from each other`, async ({ page }) => {
    for (const [width, columns] of [[320, 1], [768, 1], [1440, 3]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const items = page.locator('.assurance-feature-box');
      await expect(items).toHaveCount(3);
      const boxes = [];
      for (let i = 0; i < 3; i++) {
        const item = items.nth(i);
        const [icon, heading, text] = [await box(item.locator('span').first()), await box(item.locator('h3')), await box(item.locator('p'))];
        expect(text.y - heading.bottom, `${width}px item ${i}: heading to paragraph`).toBeGreaterThanOrEqual(7);
        expect(text.y - heading.bottom).toBeLessThanOrEqual(14);
        expect(icon.right, `${width}px item ${i}: icon beside the text`).toBeLessThanOrEqual(heading.x);
        boxes.push(await box(item));
      }
      for (let i = 1; i < 3; i++) {
        if (columns === 1) expect(boxes[i].y, `${width}px item ${i}`).toBeGreaterThanOrEqual(boxes[i - 1].bottom - 1);
        else expect(boxes[i].x, `${width}px item ${i}`).toBeGreaterThanOrEqual(boxes[i - 1].right - 1);
      }
    }
  });
}

test('the Vietnamese page: headings in sentence case, and no word of the removed claim', async ({ page }) => {
  await page.goto('/vi/packaging-logistics');
  await expect(page.locator('.pack-standards-section h2')).toHaveText('Quy chuẩn đóng gói bảo vệ đa tầng');
  await expect(page.locator('main')).not.toContainText(/nghiêm ngặt|triệt tiêu|25–35 ngày/);
  await page.goto('/packaging-logistics');
  await expect(page.locator('main')).not.toContainText(/rigorous international protocols|25-35 day/);
  await expect(page.locator('main')).toContainText('Packaging specifications are selected according to product characteristics, transport conditions and agreed buyer requirements');
});

test('the photo zoom opens from a card and from a stage, and closes with Escape', async ({ page }) => {
  await page.goto('/packaging-logistics');
  for (const trigger of ['.pack-card-media', '.stage-media']) {
    const thumb = page.locator(trigger).first();
    await expect(async () => {
      await thumb.click();
      await expect(page.getByRole('dialog')).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await expect(thumb).toBeFocused();
  }
});
