import { test } from 'vitest';
import assert from 'node:assert/strict';
import { isPageOpen, isTrial } from '@/next/pageOpen.ts';

const PRODUCTION = { VERCEL_ENV: 'production' };

test('a prepared page is open for review and closed on the public site; a published one is open everywhere', () => {
  for (const env of [{}, { VERCEL_ENV: 'preview' }, { SITE_INDEXABLE: 'false', VERCEL_ENV: 'production' }]) {
    assert.equal(isPageOpen('/a-prepared-page', env), true);
    assert.equal(isTrial(env), true);
  }
  assert.equal(isPageOpen('/a-prepared-page', PRODUCTION), false);
  assert.equal(isPageOpen('/supply-chain', PRODUCTION), true);
  assert.equal(isTrial(PRODUCTION), false);
});
