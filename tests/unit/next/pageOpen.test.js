import { test } from 'vitest';
import assert from 'node:assert/strict';
import { isPageOpen, isTrial } from '@/next/pageOpen.ts';

const PRODUCTION = { VERCEL_ENV: 'production' };

test('a prepared page is open for review and closed on the public site; a published one is open everywhere', () => {
  for (const env of [{}, { VERCEL_ENV: 'preview' }]) {
    assert.equal(isPageOpen('/a-prepared-page', env), true);
    assert.equal(isTrial(env), true);
  }
  // Production is never a review copy: turning indexing off there shows nothing more.
  for (const env of [PRODUCTION, { ...PRODUCTION, SITE_INDEXABLE: 'false' }, { SITE_INDEXABLE: 'true' }]) {
    assert.equal(isPageOpen('/a-prepared-page', env), false);
    assert.equal(isTrial(env), false);
  }
  assert.equal(isPageOpen('/supply-chain', PRODUCTION), true);
});
