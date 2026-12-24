import { test } from 'vitest';
import assert from 'node:assert/strict';
import { PRIVACY_UPDATED, privacyCopy } from '@/data/company/privacy.js';

const where = lang => privacyCopy[lang].sections.find(([title]) => /Where it goes|Thông tin được lưu ở đâu/.test(title))[1].join(' ');

test('the privacy notice describes the real processing in both languages: Google Sheets and a Telegram notification with the contact details, and two agreements', () => {
  assert.match(PRIVACY_UPDATED, /^\d{4}-\d{2}-\d{2}$/);
  for (const lang of ['en', 'vi']) {
    const text = where(lang);
    assert.match(text, /Google Sheets/);
    assert.match(text, /Telegram/);
    assert.doesNotMatch(text, /n8n|SMTP|Resend|SendGrid/i);
  }
  assert.match(where('en'), /company name, name, work email, phone number, preferred contact channel with your number or ID on it/);
  assert.match(where('vi'), /tên công ty, họ tên, email công việc, số điện thoại, kênh liên hệ ưu tiên cùng số hoặc ID/);
  assert.doesNotMatch(where('en') + where('vi'), /not sent to Telegram|không được gửi lên Telegram/);
  // The time is the server's: the moment a box was ticked is never claimed.
  assert.match(privacyCopy.en.sections[1][1][0], /the time our server received your inquiry \(the moment you ticked a box is not recorded\)/);
  assert.match(privacyCopy.vi.sections[1][1][0], /thời điểm bạn đánh dấu ô không được ghi nhận/);
  assert.match(privacyCopy.en.sections[2][1][1], /its own, separate checkbox/);
  assert.match(privacyCopy.vi.sections[2][1][1], /ô đồng ý riêng/);
  // The buyer's own email draft is still described as theirs.
  assert.ok(privacyCopy.en.sections[1][1].some(p => p.includes('email draft')));
});
