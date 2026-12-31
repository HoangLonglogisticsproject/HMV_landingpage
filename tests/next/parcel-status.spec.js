// @ts-check
import { test, expect } from '../support/e2e.js';

/** Where is my parcel (/parcel-status, /vi/tinh-trang-kien-hang): a question for a person at HMV. This build is a review copy: sending is simulated. */
for (const c of [
  { path: '/vi/tinh-trang-kien-hang', h1: 'Kiện của tôi đang ở đâu?', honest: 'Trang này chưa có tra cứu tự động', reference: 'không phải mã vận đơn', done: 'Chưa có gì gửi tới HMV' },
  { path: '/parcel-status', h1: 'Where is my parcel?', honest: 'does not show automatic tracking', reference: 'not a tracking number', done: 'Nothing was sent to HMV' },
]) {
  test(`${c.path}: says that a person looks, tells the two codes apart, shows no status and sends nothing from a review copy`, async ({ page }) => {
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST' && request.url().includes('/api/')) posts.push(request.url()); });
    await page.goto(c.path, { waitUntil: 'networkidle' });
    await expect(page.locator('h1')).toHaveText(c.h1);
    await expect(page.locator('main')).toContainText(c.honest);
    const form = page.locator('[data-status-form]');
    await form.locator('button[type=submit]').click();
    await expect(page.locator('#status-code')).toBeFocused();
    await page.locator('#status-code').fill('HMV-2027-ABCDEF');
    await expect(form).toContainText(c.reference);
    await page.locator('#status-code').fill('AB123456789VN');
    await expect(form).not.toContainText(c.reference);
    await page.locator('#status-name').fill('Nguyen Van Test');
    await page.locator('#status-phone').fill('+84912345678');
    await page.locator('#status-consent').click();
    await form.locator('button[type=submit]').click();
    await expect(form.locator('[data-simulated]')).toContainText(c.done);
    expect(posts).toEqual([]);
    expect(page.url()).not.toContain('AB123');
    for (const width of [320, 360, 768, 1920]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
    }
  });
}
