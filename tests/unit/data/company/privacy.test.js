import { test } from 'vitest';
import assert from 'node:assert/strict';
import { PRIVACY_UPDATED, privacyCopy } from '@/data/company/privacy.js';

const where = lang => privacyCopy[lang].sections.find(([title]) => /Where it goes|Thông tin được lưu ở đâu/.test(title))[1].join(' ');

test('the privacy notice describes the real processing in both languages: Google Sheets and a Telegram notification without contact details', () => {
  assert.match(PRIVACY_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  for (const lang of ['en', 'vi']) {
    const text = where(lang);
    assert.match(text, /Google Sheets/);
    assert.match(text, /Telegram/);
    assert.doesNotMatch(text, /n8n|SMTP|Resend|SendGrid/i);
  }
  assert.match(where('en'), /email address, phone number, name and notes are not sent to Telegram/);
  assert.match(where('vi'), /Địa chỉ email, số điện thoại, họ tên và ghi chú của bạn không được gửi lên Telegram/);
  // The buyer's own email draft is still described as theirs.
  assert.ok(privacyCopy.en.sections[1][1].some(p => p.includes('email draft')));
});
