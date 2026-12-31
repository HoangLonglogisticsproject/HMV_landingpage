import { test } from 'vitest';
import assert from 'node:assert/strict';
import { trafficOf } from '@/next/inquiry/traffic.js';

test('how a visit came: paid by its medium only, then the campaign’s tags, then the site it came from', () => {
  const of = (source, medium, referrer = '') => trafficOf({ utm: { source, medium }, referrer });
  for (const medium of ['cpc', 'CPC', 'paid_social', 'paid-social', 'ads', 'display']) assert.equal(of('facebook', medium, 'https://www.google.com'), 'Paid', medium);
  assert.equal(of('facebook', 'social'), 'Social');
  assert.equal(of('zalo', 'message'), 'Social');
  assert.equal(of('newsletter', 'email'), 'Email');
  assert.equal(of('partner', 'referral'), 'Campaign');
  assert.equal(of('', '', 'https://www.google.com.vn'), 'Organic search');
  assert.equal(of('', '', 'https://l.facebook.com'), 'Social');
  assert.equal(of('', '', 'https://example.org'), 'Referral');
  assert.equal(of('', '', 'https://box.com'), 'Referral');
  for (const none of ['', 'not a url']) assert.equal(of('', '', none), 'Direct or unknown');
  assert.equal(trafficOf({}), 'Direct or unknown');
});
