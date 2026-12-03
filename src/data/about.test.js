import { test } from 'vitest';
import assert from 'node:assert/strict';
import { about } from './about.js';

// The factual-accuracy corrections of the About page (PR #49, audit rows 20–24): no absolute or certification claim, the
// owner's wording for two biographies. Names, titles and the rest of each profile are unchanged.
test('no absolute reliability, certified agriculture or pesticide validation claim', () => {
  const en = JSON.stringify(about.en);
  const vi = JSON.stringify(about.vi);
  assert.doesNotMatch(en, /absolute reliability|certified Vietnamese agro-commodities|Clean & Certified|MRLs pesticide validation|monitoring pesticide residues|GlobalGAP compliance/);
  assert.doesNotMatch(vi, /Kiểm soát tiêu chuẩn kỹ thuật|kiểm soát dư lượng MRLs và GlobalGAP|đảm bảo thông quan/);
  assert.equal(about.en.purpose.intro, 'Dedicated to connecting Vietnamese agricultural products with international buyers through clear requirements and accountable coordination.');
});

test('two biographies in the owner\'s wording; every name and title unchanged', () => {
  const member = (lang, name) => about[lang].team.members.find(m => m.name === name);
  assert.equal(member('en', 'Truong Van Hieu').bio, '16 years of experience in logistics and supply chain management.');
  assert.equal(member('vi', 'Truong Van Hieu').bio, '16 năm kinh nghiệm trong lĩnh vực logistics và quản trị chuỗi cung ứng.');
  assert.match(member('vi', 'Nguyen Thanh Van').bio, /hỗ trợ thông quan đúng quy định, hạn chế rủi ro\.$/);
  for (const lang of ['en', 'vi']) assert.doesNotMatch(member(lang, 'Truong Van Hieu').bio, /certif|IATA|IMDG|pharma|dược|chứng chỉ/i, lang);
  assert.deepEqual(about.en.team.members.map(m => [m.name, m.role]), [
    ['Dr. Le Phong Hai', 'Co-founder'], ['Nguyen Thanh Van', 'Founder & CEO'], ['Ho Quang Minh', 'Co-founder'], ['Truong Van Hieu', 'Co-founder'],
  ]);
  assert.deepEqual(about.vi.team.members.map(m => m.role), ['Đồng sáng lập (Co-founder)', 'Nhà sáng lập & Giám đốc Điều hành (CEO)', 'Đồng sáng lập (Co-founder)', 'Đồng sáng lập (Co-founder)']);
});
