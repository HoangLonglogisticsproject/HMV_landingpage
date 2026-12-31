import { test } from 'vitest';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import nextConfig from '../../playwright.next.config.js';
import visualConfig from '../../playwright.next-visual.config.js';
import { CMS_ENV } from '../next-cms/env.js';
import { deliveryAdapterFromEnv } from '@/next/inquiry/adapters.js';
import { logisticsAdapterFromEnv } from '@/next/inquiry/route-assessment.js';

// No automated test may send an inquiry to Google Sheets, Telegram, a webhook or the CMS (tests/README.md, "No test sends an
// inquiry"). These are the settings that keep it so.
const root = path.resolve(import.meta.dirname, '../..');

/** A machine with every delivery configured (made-up values). */
const machine = {
  CMS_INQUIRY_URL: 'https://cms.example/x', CMS_INQUIRY_SECRET: 'x'.repeat(32), INQUIRY_WEBHOOK_URL: 'https://hook.example/x',
  GOOGLE_SHEETS_CLIENT_EMAIL: 'a@b.example', GOOGLE_SHEETS_PRIVATE_KEY: '-----BEGIN PRIVATE KEY-----\\nabc\\n-----END PRIVATE KEY-----\\n',
  GOOGLE_SHEETS_LEADS_ID: 'a'.repeat(44), GOOGLE_SHEETS_LEADS_TAB: 'Leads', TELEGRAM_NOTIFICATIONS_ENABLED: 'true',
};

test('the servers of the end-to-end suites are their own and have no delivery, whatever else the machine has configured', () => {
  for (const { webServer } of [nextConfig, visualConfig]) assert.deepEqual([webServer.reuseExistingServer, webServer.env.INQUIRY_DELIVERY], [false, '']);
  assert.ok(deliveryAdapterFromEnv({ ...machine, INQUIRY_DELIVERY: 'sheets' }), 'the same machine with a mode does deliver');
  for (const env of [nextConfig.webServer.env, CMS_ENV]) {
    assert.equal(deliveryAdapterFromEnv({ ...machine, ...env }), null);
    assert.equal(logisticsAdapterFromEnv({ ...machine, ...env }), null);
  }
});

test('every browser suite uses the `test` that keeps forms away from the server', () => {
  const specs = globSync('tests/{next,next-cms,next-visual}/**/*.spec.js', { cwd: root });
  assert.ok(specs.length > 40);
  for (const spec of specs) assert.match(readFileSync(path.join(root, spec), 'utf8'), /import \{ test, expect \} from '\.\.\/support\/e2e\.js';/, spec);
});

test('a unit test has no network', async () => {
  await assert.rejects(fetch('https://sheets.googleapis.com/'), /no network/);
});

test('a Vercel deployment that is not Production delivers nowhere, even with every key of Production', () => {
  for (const INQUIRY_DELIVERY of ['sheets', 'sheets+webhook', 'webhook', 'cms', 'log']) {
    for (const VERCEL_ENV of ['preview', 'development', 'staging']) {
      assert.equal(deliveryAdapterFromEnv({ ...machine, INQUIRY_DELIVERY, VERCEL_ENV }), null, `${INQUIRY_DELIVERY} on ${VERCEL_ENV}`);
    }
  }
  assert.ok(deliveryAdapterFromEnv({ ...machine, INQUIRY_DELIVERY: 'sheets', VERCEL_ENV: 'production' }), 'Production keeps its delivery');
});
