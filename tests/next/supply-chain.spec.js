// @ts-check
import { test, expect } from '@playwright/test';

/**
 * PR #50: the pages that share the Vietnamese sentence-case pass with the Packaging page. The Supply Chain page is now the
 * integrated supply chain capability (the steps of a transaction, the lines it connects, one call to action per need):
 * its calls to action wrap on a phone, neither page scrolls sideways from 320 px, in both languages, and the headings read
 * in natural Vietnamese.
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

test('the Supply Chain page: its three calls to action stay on a 320 px page', async ({ page }) => {
  for (const path of ['/supply-chain', '/vi/supply-chain']) {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(path);
    const ctas = page.locator('section[aria-labelledby="cta-title"]').locator('a, button');
    await expect(ctas).toHaveCount(3);
    for (const box of await ctas.evaluateAll(els => els.map(el => el.getBoundingClientRect().toJSON()))) {
      expect(box.x, path).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width, path).toBeLessThanOrEqual(320);
    }
  }
});

test('the Vietnamese Supply Chain and About headings are in sentence case', async ({ page }) => {
  await page.goto('/vi/supply-chain');
  await expect(page.locator('main h2')).toHaveText([
    'Các bước của một giao dịch', 'Mỗi mắt xích đều quan trọng.', 'Các mảng kinh doanh được kết nối', 'Bắt đầu từ nhu cầu của bạn',
  ]);
  // No wind energy, no "closed-loop" operation: the strategic projects have their own page, the lines are coordinated.
  await expect(page.locator('main')).not.toContainText(/điện gió|khép kín|Net Zero/);
  await page.goto('/vi/about');
  for (const heading of ['Tầm nhìn, sứ mệnh và giá trị cốt lõi', '4 giá trị cốt lõi', 'Hội đồng sáng lập HMV Global']) {
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
  }
});
