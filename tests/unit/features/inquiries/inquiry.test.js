import { afterEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { contactChannels } from '@/lib/inquiry';
import { companyFacts } from '@/data/company/companyFacts';
import { createInquiryMailto, hasEmailDraft } from '@/features/inquiries/inquiry.js';

const MANAGEMENT_MAILBOX = companyFacts.managementContact.email;
const buyer = { name: 'Buyer', company: 'Company', email: 'buyer@example.com', product: 'Passion fruit', destination: 'Germany', message: 'Fresh fruit & documents' };
const bodyOf = url => new URLSearchParams(url.split('?')[1]).get('body');

afterEach(() => {
  contactChannels.email = undefined;
});

test('no commercial mailbox configured: no draft is offered and no mailto: URL exists, the management mailbox is no fallback', () => {
  for (const value of [undefined, '', '  ', 'not-an-email', 'sales@example.com', 'sales@hmv.example', 'sales@hmv.test', 'sales@hmvglobal.com', 'x@localhost', 'a?bcc=b@c.de@hmv-sales.com']) {
    contactChannels.email = value;
    assert.equal(hasEmailDraft(), false, String(value));
    assert.equal(createInquiryMailto(buyer), null, String(value));
  }
  contactChannels.email = undefined;
  assert.equal(createInquiryMailto(buyer), null);
  assert.ok(MANAGEMENT_MAILBOX.includes('@'));
});

test('a configured commercial mailbox is the only recipient: the draft says it prepared an email, nothing is delivered', () => {
  contactChannels.email = ' sales@hmv-sales.com ';
  assert.equal(hasEmailDraft(), true);
  const url = createInquiryMailto(buyer);
  assert.equal(url.split('?')[0], 'mailto:sales@hmv-sales.com');
  assert.ok(!url.includes(MANAGEMENT_MAILBOX));
  const params = new URLSearchParams(url.split('?')[1]);
  assert.equal(params.get('subject'), 'Trade inquiry — Passion fruit');
  assert.ok(bodyOf(url).includes('Fresh fruit & documents'));
});

test('RFQ includes estimated volume and destination port', () => {
  contactChannels.email = 'sales@hmv-sales.com';
  const body = bodyOf(createInquiryMailto({ company: 'Co', email: 'b@x.com', product: 'Bananas', volume: '2 x 40ft / month', port: 'Rotterdam', message: 'm' }));
  assert.ok(body.includes('Estimated volume: 2 x 40ft / month'));
  assert.ok(body.includes('Destination port: Rotterdam'));
});

test('product-page RFQ: requirement fields and Incoterm in the draft, blank ones left out', () => {
  contactChannels.email = 'sales@hmv-sales.com';
  const body = bodyOf(createInquiryMailto({
    company: 'Co', email: 'b@x.com', product: 'Dried cassava chips', volume: '5000', port: 'Qinzhou', incoterm: 'CIF',
    requirements: [['Application', 'Animal feed'], ['Required starch %', ' 70 '], ['Maximum moisture %', '']], message: '',
  }));
  assert.ok(body.includes('Application: Animal feed\nRequired starch %: 70\nIncoterm: CIF'));
  assert.ok(!body.includes('Maximum moisture'));
});
