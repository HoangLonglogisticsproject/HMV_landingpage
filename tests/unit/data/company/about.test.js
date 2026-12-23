import { test } from 'vitest';
import assert from 'node:assert/strict';
import { about, aboutSeo } from '@/data/company/about.js';

// The factual-accuracy corrections of the About page (PR #49, audit rows 20–24 and the final acceptance): no absolute,
// certification, cargo-acceptance or guaranteed-clearance claim anywhere on the page, the owner's wording for the
// biographies, chips and mission. Names, titles and experience figures are unchanged. Standards may be named as
// expertise or as requirements (Dr. Le Phong Hai's "GlobalGAP & MRLs"), never as a certification HMV or its products hold.
const member = (lang, name) => about[lang].team.members.find(m => m.name === name);

test('the whole About content, EN and VI: no claim of certification, special cargo handling or guaranteed clearance', () => {
  const claims = {
    en: /absolute reliability|certified|Certified|certification|IATA|IMDG|Dangerous Goods|Pharma|accredit|GlobalGAP (certified|compliance|compliant)|meeting export standards|MRLs pesticide validation|monitoring pesticide residues|ensuring compliant clearance|minimal risk|guarantee/,
    vi: /đạt chuẩn|chứng nhận|chứng chỉ|IATA|IMDG|Dangerous Goods|Pharma|dược phẩm|hàng nguy hiểm|Kiểm soát tiêu chuẩn kỹ thuật|kiểm soát dư lượng MRLs và GlobalGAP|đảm bảo thông quan|bảo đảm thông quan/,
  };
  for (const lang of ['en', 'vi']) assert.doesNotMatch(JSON.stringify(about[lang]), claims[lang], lang);
  // GlobalGAP and MRLs remain only as the agronomist's expertise.
  for (const lang of ['en', 'vi']) {
    const mentions = about[lang].team.members.filter(m => JSON.stringify(m).includes('GlobalGAP')).map(m => m.name);
    assert.deepEqual(mentions, ['Dr. Le Phong Hai'], lang);
    assert.equal(JSON.stringify({ ...about[lang], team: null }).includes('GlobalGAP'), false, lang);
  }
  // The parent brand: the purpose is the connection between businesses, no longer one product group.
  assert.equal(about.en.purpose.intro, 'Dedicated to connecting Vietnamese and international businesses through clear requirements and accountable coordination.');
});

test('mission and its highlights: the parent brand of an ecosystem, no promise beyond coordination', () => {
  // No turnkey, door-to-door or global-network promise (claim register): delivery is to the point agreed in each contract,
  // and the founders' years stay in their own biographies, never summed into the company's.
  for (const lang of ['en', 'vi']) {
    const { mission, values, team } = about[lang];
    assert.doesNotMatch(JSON.stringify({ mission, values, closing: team.closingText }),
      /end-to-end|door|trọn gói|tận cửa|tận nơi|Global Multimodal|hàng đầu|\d+ years|\d+ năm|[Dd]ecades|Hàng chục năm/, lang);
  }
  assert.match(about.en.mission.text, /^To connect the links of international B2B trade in one coordinated supply chain: /);
  assert.match(about.vi.mission.text, /^Kết nối các mắt xích của thương mại B2B quốc tế trong một chuỗi cung ứng được điều phối thống nhất: /);
  assert.deepEqual([about.en.hero.title, about.vi.hero.title], ['About HMV Global', 'Về HMV Global']);
  // The page's own title and description, in each language, within what a result page shows.
  for (const lang of ['en', 'vi']) assert.ok(aboutSeo[lang].title && aboutSeo[lang].description.length <= 160, lang);
});

test('biographies and expertise chips in the owner\'s wording; every name, title and experience figure unchanged', () => {
  assert.equal(member('en', 'Truong Van Hieu').bio, '16 years of experience in logistics and supply chain management.');
  assert.equal(member('vi', 'Truong Van Hieu').bio, '16 năm kinh nghiệm trong lĩnh vực logistics và quản trị chuỗi cung ứng.');
  assert.deepEqual(member('en', 'Truong Van Hieu').specialties, ['International Logistics', 'Supply Chain Coordination', 'Logistics Planning', 'Multimodal Logistics']);
  assert.deepEqual(member('vi', 'Truong Van Hieu').specialties, ['Logistics quốc tế', 'Điều phối chuỗi cung ứng', 'Hoạch định logistics', 'Multimodal Logistics']);
  assert.equal(member('en', 'Nguyen Thanh Van').bio, '30 years in customs — deep knowledge of procedures, tariffs and rules of origin, supporting compliant customs clearance and reducing avoidable risks.');
  assert.match(member('vi', 'Nguyen Thanh Van').bio, /hỗ trợ thông quan đúng quy định, hạn chế rủi ro\.$/);
  assert.deepEqual(about.en.team.members.map(m => [m.name, m.role, m.badge]), [
    ['Dr. Le Phong Hai', 'Co-founder', 'PhD in Agriculture'],
    ['Nguyen Thanh Van', 'Founder & CEO', '30 Years Experience'],
    ['Ho Quang Minh', 'Co-founder', '25 Years Experience'],
    ['Truong Van Hieu', 'Co-founder', '16 Years Experience'],
  ]);
  assert.deepEqual(about.vi.team.members.map(m => [m.name, m.role]), [
    ['Dr. Le Phong Hai', 'Đồng sáng lập (Co-founder)'], ['Nguyen Thanh Van', 'Nhà sáng lập & Giám đốc Điều hành (CEO)'],
    ['Ho Quang Minh', 'Đồng sáng lập (Co-founder)'], ['Truong Van Hieu', 'Đồng sáng lập (Co-founder)'],
  ]);
  assert.deepEqual(about.vi.team.members.map(m => m.badge).slice(1), ['30 năm kinh nghiệm', '25 năm kinh nghiệm', '16 năm kinh nghiệm']);
});

// Natural Vietnamese capitalization (PR #50): the first word and proper nouns only, no English gloss in the heading. The titles of the
// leadership (above), the intentionally uppercase eyebrows and the acronyms are untouched.
test('the Vietnamese headings are in sentence case', () => {
  const { purpose, vision, mission, values, team } = about.vi;
  assert.deepEqual([purpose.title, vision.goalTitle, mission.title, values.title, team.title, team.closingTitle], [
    'Tầm nhìn, sứ mệnh và giá trị cốt lõi', 'Mục tiêu và tầm nhìn 2028', 'Điều phối chuỗi cung ứng tích hợp', '4 giá trị cốt lõi',
    'Hội đồng sáng lập HMV Global', 'Kết nối thế giới với tinh thần trách nhiệm',
  ]);
  assert.deepEqual(values.items.map(item => item.title), ['Một đầu mối thương mại', 'Chuẩn hóa pháp lý và xuất xứ', 'Chất lượng dựa trên chuyên môn nông học', 'Hỗ trợ logistics xuyên biên giới']);
  assert.equal(team.members[0].badge, 'Tiến sĩ nông nghiệp');
  assert.deepEqual([purpose.eyebrow, team.eyebrow], ['ĐỊNH HƯỚNG PHÁT TRIỂN', 'ĐỘI NGŨ SÁNG LẬP & LÃNH ĐẠO']);
});
