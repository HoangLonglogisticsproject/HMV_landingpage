// @ts-check
import { test, expect } from '@playwright/test';

/**
 * PR #50: the pages that share the Vietnamese sentence-case pass with the Packaging page. The Supply Chain page's closing button
 * ("View Real Packaging & Container Freight Protocols", 420 px on one line) used to widen the page past a phone's width; it wraps
 * now. Neither page scrolls sideways from 320 px, in both languages, and the headings read in natural Vietnamese.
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

test('the Supply Chain page: the Packaging link wraps inside its button and stays on the page', async ({ page }) => {
  for (const [path, label] of [['/supply-chain', /View Real Packaging & Container Freight Protocols/], ['/vi/supply-chain', /Xem tiêu chuẩn thực tế đóng gói và đóng container/]]) {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(path);
    const link = page.getByRole('link', { name: label });
    await expect(link).toHaveAttribute('href', path === '/vi/supply-chain' ? '/vi/packaging-logistics' : '/packaging-logistics');
    const box = await link.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, path).toBeLessThanOrEqual(320);
    expect(box.height, `${path}: wrapped onto more than one line`).toBeGreaterThan(40);
  }
});

test('the Vietnamese Supply Chain and About headings are in sentence case', async ({ page }) => {
  await page.goto('/vi/supply-chain');
  await expect(page.locator('.supply-pillars-wrapper h2')).toHaveText([
    'Năng lực vùng trồng và nông sản xuất khẩu', 'Dự án điện gió và chuyển đổi năng lượng xanh', 'Năng lực vận hành logistics khép kín',
  ]);
  await page.goto('/vi/about');
  for (const heading of ['Tầm nhìn, sứ mệnh và giá trị cốt lõi', '4 giá trị cốt lõi', 'Hội đồng sáng lập HMV Global']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});
