import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { companyFacts, corporateLabels, managementPhoneHref } from './companyFacts.js';

const root = path.resolve(import.meta.dirname, '../..');

test('the register holds the owner-approved facts, in English and Vietnamese', () => {
  const { legalName, brand, taxId, website, operatingOffice, registeredAddress, managementContact } = companyFacts;
  assert.deepEqual([legalName.en, legalName.vi, brand, taxId, website], ['HMV GLOBAL CO., LTD', 'CÔNG TY TNHH HMV GLOBAL', 'HMV Global', '0319744412', 'https://www.hmv-global.com']);
  assert.equal(operatingOffice.address.en, '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street, Phu Nhuan Ward, Ho Chi Minh City, Vietnam');
  assert.equal(operatingOffice.address.vi, 'Tầng 5, tòa nhà MDA, 240 Nguyễn Đình Chính, phường Phú Nhuận, TP.HCM, Việt Nam');
  assert.equal(registeredAddress.address.en, '15A/17 Le Thanh Ton Street, Sai Gon Ward, Ho Chi Minh City, Vietnam');
  assert.equal(registeredAddress.address.vi, '15A/17 Lê Thánh Tôn, phường Sài Gòn, TP.HCM, Việt Nam');
  assert.notEqual(operatingOffice.address.en, registeredAddress.address.en);
  assert.deepEqual([managementContact.email, managementContact.phone, managementPhoneHref], ['minhho@hmv-global.com', '+84 389 335 577', 'tel:+84389335577']);
  // Neutral labels: no title or name is inferred from the mailbox.
  assert.deepEqual([managementContact.label.en, managementContact.label.vi], ['Management Contact', 'Liên hệ ban lãnh đạo']);
  assert.deepEqual(Object.keys(managementContact).sort(), ['email', 'label', 'phone']);
  assert.deepEqual([corporateLabels.title.vi, corporateLabels.taxId.vi, corporateLabels.operatingOffice.vi, corporateLabels.registeredAddress.vi],
    ['Thông tin doanh nghiệp', 'Mã số thuế', 'Văn phòng giao dịch', 'Địa chỉ đăng ký']);
});

const read = file => readFileSync(path.join(root, file), 'utf8');

test('llms.txt states the approved identity and the current inquiry flow, and none of the stale facts', () => {
  const text = read('public/llms.txt');
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;
  for (const fact of [legalName.en, legalName.vi, taxId, operatingOffice.address.en, registeredAddress.address.en, managementContact.email, managementContact.phone,
    'https://www.hmv-global.com/contact', 'https://www.hmv-global.com/logistics/vietnam-cambodia-consolidation', 'reference number', 'Quick RFQ', 'HMV Trade Desk']) {
    assert.ok(text.includes(fact), fact);
  }
  for (const stale of ['@hmvglobal.com', 'vannguyen', 'General Manager', 'Chairman', 'Managing Director', 'prepares an email draft', 'Floor 5', '909 123 456']) {
    assert.ok(!text.includes(stale), stale);
  }
  // The management mailbox is described as a corporate contact, not the sales destination; no internal delivery detail is published.
  assert.match(text, /not a sales channel/);
  for (const internal of ['spreadsheet', 'Telegram', 'docs.google.com', 'GOOGLE_SHEETS', 'n8n']) assert.ok(!text.includes(internal), internal);
});

/** The production files of the site: sources, routes and public text assets, never tests, fixtures or internal documents. */
function* production(dir) {
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) yield* production(file);
    else if (/\.(jsx?|tsx?|css|txt|json|html)$/.test(entry.name) && !/\.test\.|\.spec\./.test(entry.name) && !file.startsWith('src/test/') && !file.includes('/fixtures/')) yield file;
  }
}

test('no production file carries a retired contact detail: placeholder hotline, old mailboxes, named representatives or hardcoded Zalo/WhatsApp links', () => {
  const retired = [/@hmvglobal\.com/i, /909 ?123 ?456/, /support@/i, /vannguyen/i, /\bHotline\b/i, /Ms\. Van Nguyen/, /Mr\. Hieu Truong/, /Ho Quang Minh.*(Chairman|Chủ tịch)/,
    /Floor 5, 240/, /zalo\.me\/\d/, /wa\.me\/\d/];
  const found = [];
  for (const dir of ['src', 'app', 'public']) {
    for (const file of production(dir)) {
      const code = read(file);
      for (const re of retired) if (re.test(code)) found.push(`${file}: ${re}`);
    }
  }
  assert.deepEqual(found, []);
});

test('the management mailbox and phone are written once, in the register: no other production file repeats them', () => {
  const { email, phone } = companyFacts.managementContact;
  const repeats = [];
  for (const dir of ['src', 'app']) {
    for (const file of production(dir)) {
      if (file === 'src/data/companyFacts.js') continue;
      const code = read(file);
      if (code.includes(email) || code.includes(phone) || code.includes('389335577')) repeats.push(file);
    }
  }
  assert.deepEqual(repeats, []);
});

test('mailto: and tel: links exist in the corporate blocks only, never in a conversion path', () => {
  const links = [];
  for (const file of production('src')) {
    if (/[`'"](mailto|tel):/.test(read(file))) links.push(file);
  }
  assert.deepEqual(links.sort(), [
    'src/components/layout/Footer.jsx',
    'src/data/companyFacts.js',
    'src/features/inquiries/CorporateInformation.jsx',
    // The follow-up channels and the email-draft helper use only the owner-configured commercial mailbox (no default).
    'src/features/inquiries/inquiry.js',
    'src/features/trade-desk/channels.js',
    // Link sanitizer of article rich text (an allow-list of protocols), not a contact detail.
    'src/lib/safeUrl.js',
  ]);
});
