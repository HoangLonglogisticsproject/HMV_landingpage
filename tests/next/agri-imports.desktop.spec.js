// @ts-check
import { test, expect } from '../support/e2e.js';

/** The owner's matrix (application × side × status), as a visitor goes through it in each language: 24 records, simulated. */
const USES = [['corn', 'CORN_FOOD'], ['corn', 'CORN_FEED'], ['soy', 'SOY_FOOD'], ['soy', 'SOY_EDIBLE_OIL']];
const CODES = {
  buyer: { NON: 'REQUIREMENT NON_GMO_REQUIRED · PENDING_REVIEW', GM: 'REQUIREMENT GMO_ACCEPTED · PENDING_REVIEW', UNKNOWN: 'REQUIREMENT UNCONFIRMED · MANUAL_REVIEW' },
  supplier: { NON: 'DECLARATION NON_GMO · PENDING_REVIEW', GM: 'DECLARATION GMO · PENDING_REVIEW', UNKNOWN: 'DECLARATION UNCONFIRMED · MANUAL_REVIEW' },
};
const TYPES = { buyer: 'BUYER_INTEREST', supplier: 'SUPPLIER_INTRO' };

for (const path of ['/vi/ecosystem/agri-trade/imports/us', '/ecosystem/agri-trade/imports/us']) {
  test(`24 combinations: ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: 'networkidle' });
    const panel = page.locator('[data-import-dialog]');
    const pick = (group, value) => panel.locator(`#import-${group}-legend + [role=radiogroup] button[value="${value}"]`).click();
    for (const [product, use] of USES) {
      await page.locator(`[data-product="${product}"] button`).click();
      await pick('use', use);
      for (const role of /** @type {const} */ (['buyer', 'supplier'])) {
        await pick('role', role);
        for (const [status, code] of Object.entries(CODES[role])) {
          await pick('status', status);
          await panel.getByRole('button', { name: /^(Prepare|Soạn)/ }).click();
          await page.getByRole('button', { name: /made-up details|thông tin giả/ }).click();
          await page.locator('#import-consent').click();
          await page.getByRole('button', { name: /Simulate sending|Gửi thử/ }).click();
          await expect(page.locator('[data-trial] dl')).toContainText(`Notes${TYPES[role]} · ${use} · ${code}`);
          await panel.getByRole('button', { name: /^(Back|Quay lại)$/ }).click();
        }
      }
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
    }
    // Interest is counted in the page only, and none of it as a lead.
    const events = await page.evaluate(() => /** @type {any} */ (window).dataLayer.map(e => e.event));
    expect(events.filter(e => e === 'import_status')).toHaveLength(24);
    expect(events).not.toContain('generate_lead');
  });
}
