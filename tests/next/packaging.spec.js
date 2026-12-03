// @ts-check
import { test, expect } from '@playwright/test';

/**
 * Packaging page layout (PR #50, UI-01…UI-08): what only a browser can measure. The hero's type, the top clearance, the
 * specification strip's columns, the card metadata row, the stage overlay inside its frame and the alternating stages, the product
 * protection call to action (12–16 px between the buttons, at least 44 px high), a single checkmark per point, and no horizontal
 * scroll from 320 px, in both languages. Tolerances allow the Linux CI fonts to set text a little wider than a developer's machine.
 */
const PAGES = [
  { lang: 'en', path: '/packaging-logistics' },
  { lang: 'vi', path: '/vi/packaging-logistics' },
];
const WIDTHS = [320, 390, 768, 1024, 1079, 1080, 1440];

const box = async locator => {
  const b = await locator.boundingBox();
  if (!b) throw new Error('not visible');
  return { ...b, right: b.x + b.width, bottom: b.y + b.height };
};

for (const { path } of PAGES) {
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
      const h1 = page.locator('h1');
      const style = await h1.evaluate(el => { const s = getComputedStyle(el); return { size: parseFloat(s.fontSize), weight: Number(s.fontWeight), family: s.fontFamily, line: parseFloat(s.lineHeight) / parseFloat(s.fontSize) }; });
      expect(style.size, `${width}px h1 size`).toBeGreaterThanOrEqual(min);
      expect(style.size, `${width}px h1 size`).toBeLessThanOrEqual(max);
      expect(style.weight).toBeGreaterThanOrEqual(700);
      expect(style.family).toContain('Plus Jakarta Sans');
      expect(style.line).toBeLessThan(1.25);
      // The supporting copy 15–17 px, at a controlled width, and the h1 is larger than every other heading of the page.
      const copy = await page.locator('.pack-hero-section p').evaluate(el => ({ size: parseFloat(getComputedStyle(el).fontSize), width: el.getBoundingClientRect().width }));
      expect(copy.size).toBeGreaterThanOrEqual(15);
      expect(copy.size).toBeLessThanOrEqual(17.5);
      expect(copy.width).toBeLessThanOrEqual(720);
      const h2 = await page.locator('.pack-standards-section h2').evaluate(el => parseFloat(getComputedStyle(el).fontSize));
      expect(style.size, `${width}px: h1 above h2`).toBeGreaterThan(h2);
      // The badge sits close below the shared clearance of <main> (24 px) and the sticky header: no 98 px of its own.
      const main = await box(page.locator('main'));
      const badge = await box(page.locator('.pack-hero-section > div > div').first().locator('div').first());
      expect(badge.y - main.y, `${width}px: top clearance of the hero`).toBeLessThan(100);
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

  test(`${path}: a card's badge and number are on one row, apart, and the zoom icon is inside the photo`, async ({ page }) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const cards = page.locator('.pack-card');
      for (let i = 0; i < 4; i++) {
        const card = cards.nth(i);
        const badge = await box(card.locator('.pack-card-badge'));
        const num = await box(card.locator('.pack-card-num'));
        expect(num.x - badge.right, `${width}px card ${i}: number apart from the badge`).toBeGreaterThanOrEqual(8);
        expect(Math.abs(num.y - badge.y), `${width}px card ${i}: one row`).toBeLessThan(badge.height);
        const media = await box(card.locator('.pack-card-media'));
        const zoom = await box(card.locator('.pack-zoom-btn'));
        expect(zoom.x).toBeGreaterThanOrEqual(media.x);
        expect(zoom.right).toBeLessThanOrEqual(media.right + 0.5);
        expect(zoom.bottom).toBeLessThanOrEqual(media.bottom + 0.5);
        // The card's title does not overlap the metadata above it.
        expect((await box(card.locator('h3'))).y).toBeGreaterThanOrEqual(Math.max(badge.bottom, num.bottom) - 1);
      }
    }
  });

  test(`${path}: a stage: the overlay stays inside the photograph's frame, one checkmark per point, the photograph and the text alternate from 1024 px`, async ({ page }) => {
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const rows = page.locator('.transport-stage-row');
      for (let i = 0; i < 3; i++) {
        const row = rows.nth(i);
        const media = await box(row.locator('.stage-media'));
        const pill = await box(row.locator('.stage-stat-pill'));
        expect(pill.x, `${width}px stage ${i}`).toBeGreaterThanOrEqual(media.x);
        expect(pill.right, `${width}px stage ${i}`).toBeLessThanOrEqual(media.right + 0.5);
        expect(pill.bottom, `${width}px stage ${i}: not clipped below the frame`).toBeLessThanOrEqual(media.bottom + 0.5);
        expect(pill.y).toBeGreaterThanOrEqual(media.y);
        expect(await row.locator('.stage-checklist li svg').count()).toBe(3);
        // The legacy `li::before` check is gone: nothing is painted before the text.
        expect(await row.locator('.stage-checklist li').first().evaluate(el => getComputedStyle(el, '::before').content)).toMatch(/^(none|normal)$/);
        const content = await box(row.locator('.stage-content'));
        if (width >= 1024) {
          // The photograph and the text sit side by side; the odd rows swap their sides.
          expect(Math.abs(media.y + media.height / 2 - (content.y + content.height / 2)), `${width}px`).toBeLessThan(Math.max(media.height, content.height) / 2);
          if (i % 2 === 1) expect(content.x, `${width}px stage ${i}: text first`).toBeLessThan(media.x);
          else expect(media.x, `${width}px stage ${i}: photograph first`).toBeLessThan(content.x);
        } else {
          expect(media.y, `${width}px stage ${i}: the photograph, then the text`).toBeLessThan(content.y);
        }
      }
    }
  });

  test(`${path}: product protection: the buttons are apart (12–16 px), at least 44 px high, and wrap or stack on a phone`, async ({ page }) => {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const [first, second] = await page.locator('.assurance-actions a').all();
      const [a, b] = [await box(first), await box(second)];
      expect(a.height, `${width}px primary`).toBeGreaterThanOrEqual(43.5);
      expect(b.height, `${width}px secondary`).toBeGreaterThanOrEqual(43.5);
      const sideBySide = Math.abs(a.y - b.y) < 4;
      const gap = sideBySide ? b.x - a.right : b.y - a.bottom;
      expect(gap, `${width}px gap between the buttons`).toBeGreaterThanOrEqual(11.5);
      expect(gap, `${width}px gap between the buttons`).toBeLessThanOrEqual(16.5);
      // A phone stacks them at full width of the column.
      if (width <= 390) {
        expect(sideBySide).toBe(false);
        expect(Math.abs(a.width - b.width)).toBeLessThan(2);
      }
      // About 24 px below the paragraph, and the buttons stay inside the card.
      const paragraph = await box(page.locator('.pack-assurance-card p').first());
      expect(a.y - paragraph.bottom, `${width}px below the paragraph`).toBeGreaterThanOrEqual(20);
      expect(a.y - paragraph.bottom).toBeLessThanOrEqual(32);
      const card = await box(page.locator('.pack-assurance-card'));
      for (const button of [a, b]) {
        expect(button.x).toBeGreaterThanOrEqual(card.x);
        expect(button.right).toBeLessThanOrEqual(card.right + 0.5);
      }
    }
  });

  test(`${path}: the three capabilities: an icon, a heading and a paragraph each, 8–12 px apart, separated from each other`, async ({ page }) => {
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const items = page.locator('.assurance-feature-box');
      expect(await items.count()).toBe(3);
      let previousBottom = -Infinity;
      for (let i = 0; i < 3; i++) {
        const item = items.nth(i);
        const [icon, heading, text] = [await box(item.locator('span').first()), await box(item.locator('h3')), await box(item.locator('p'))];
        expect(text.y - heading.bottom, `${width}px item ${i}: heading to paragraph`).toBeGreaterThanOrEqual(7);
        expect(text.y - heading.bottom).toBeLessThanOrEqual(14);
        expect(icon.x + icon.width, `${width}px item ${i}: icon beside the text`).toBeLessThanOrEqual(heading.x);
        const whole = await box(item);
        expect(whole.y, `${width}px item ${i}: apart from the previous one`).toBeGreaterThanOrEqual(previousBottom - 1);
        previousBottom = whole.bottom;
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

test('the photo zoom still opens from a card and from a stage, and closes with Escape', async ({ page }) => {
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
