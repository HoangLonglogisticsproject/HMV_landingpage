import { test } from 'vitest';
import assert from 'node:assert/strict';
import { CHANNEL_VARIABLES, e2eEnv } from '../../scripts/build-for-e2e.mjs';

test('the end-to-end build clears every commercial channel and measurement variable and leaves the rest of the environment alone', () => {
  assert.deepEqual([...CHANNEL_VARIABLES].sort(), ['NEXT_PUBLIC_HMV_GA_MEASUREMENT_ID', 'NEXT_PUBLIC_HMV_META_PIXEL_ID', 'NEXT_PUBLIC_HMV_SALES_EMAIL', 'NEXT_PUBLIC_HMV_WHATSAPP', 'NEXT_PUBLIC_HMV_ZALO_URL']);
  const env = e2eEnv({ PATH: '/bin', NEXT_PUBLIC_HMV_SALES_EMAIL: 'sales@hmv-sales.com', NEXT_PUBLIC_HMV_ZALO_URL: 'https://zalo.me/1', CMS_INQUIRY_SECRET: 's' });
  for (const name of CHANNEL_VARIABLES) assert.equal(env[name], '', name);
  assert.deepEqual([env.PATH, env.CMS_INQUIRY_SECRET], ['/bin', 's']);
  // Unset ones are set (empty) too, so an .env file cannot supply them.
  assert.equal(Object.hasOwn(e2eEnv({}), 'NEXT_PUBLIC_HMV_WHATSAPP'), true);
});
