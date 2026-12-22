import { test } from 'vitest';
import assert from 'node:assert/strict';
import { tradeSolutions } from '@/data/tradeSolutions.js';
import { claimsIn } from '@/data/unsupportedClaims.js';
import { localizePath, PAGES, PRODUCT_PATHS } from '@/i18n/routes.js';
import { findArticle } from '@/data/articles/articles.js';

// Every localized string of the page, with where it is.
function* strings(node, path = '') {
  if (node && typeof node === 'object' && 'en' in node && 'vi' in node) {
    for (const lang of ['en', 'vi']) {
      for (const text of [node[lang]].flat()) yield [`${path}.${lang}`, text];
    }
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) yield* strings(value, `${path}.${key}`);
  }
}
const all = [...strings(tradeSolutions)];

test('the owner-approved headline, lead and calls to action', () => {
  const { hero } = tradeSolutions;
  assert.deepEqual(hero.title.en, ['From sourcing', 'to trade execution.']);
  assert.deepEqual(hero.title.vi, ['Từ nguồn cung', 'đến thực hiện giao dịch.']);
  assert.equal(hero.lead.en, "HMV Global combines agricultural sourcing, international commercial negotiation and supply chain coordination to develop supply arrangements around each buyer's business requirements.");
  assert.equal(hero.lead.vi, 'HMV Global kết hợp năng lực tổ chức nguồn cung nông sản, đàm phán thương mại quốc tế và điều phối chuỗi cung ứng để xây dựng phương án cung ứng phù hợp với nhu cầu của từng doanh nghiệp.');
  // The page of the Sourcing & International Trade line: its main action is a sourcing request (any product).
  assert.deepEqual([hero.badge.en, hero.badge.vi], ['SOURCING & INTERNATIONAL TRADE', 'TÌM NGUỒN & THƯƠNG MẠI QUỐC TẾ']);
  assert.deepEqual([hero.primary.en, hero.primary.vi], ['Send a sourcing request', 'Gửi yêu cầu tìm nguồn hàng']);
  assert.match(hero.figuresLabel.en, /not the age of the company/);
  // The founding team's experience, never a number until it is evidenced (claim register P3).
  assert.doesNotMatch(`${hero.figures.en} ${hero.figures.vi}`, /\d/);
});

test('five capabilities state the value; seven steps apply them, with the expected (not guaranteed) outputs', () => {
  const { capabilities, process } = tradeSolutions;
  assert.deepEqual(capabilities.items.map(c => c.name.en), ['Agricultural Sourcing', 'Commercial Negotiation', 'Contract Coordination', 'Trade Execution', 'Long-term Supply Development']);
  const keys = new Set(capabilities.items.map(c => c.key));
  assert.equal(process.steps.length, 7);
  for (const step of process.steps) {
    assert.ok(keys.has(step.capability), step.title.en);
    for (const field of ['title', 'hmv', 'buyer', 'output']) for (const lang of ['en', 'vi']) assert.ok(step[field][lang], `${step.title.en} ${field} ${lang}`);
  }
  // Every capability is applied by at least one step, in the order of the band.
  assert.deepEqual([...new Set(process.steps.map(s => s.capability))], [...keys]);
  // The capability lines are not the steps' descriptions repeated.
  for (const c of capabilities.items) for (const s of process.steps) assert.notEqual(c.line.en, s.hmv.en);
  const [negotiate, structure] = [process.steps[3], process.steps[4]];
  assert.equal(negotiate.capability, 'negotiation');
  assert.deepEqual([negotiate.output.en, negotiate.output.vi], ['Proposed commercial terms for mutual agreement.', 'Các điều kiện thương mại đề xuất để hai bên thống nhất.']);
  assert.deepEqual([structure.output.en, structure.output.vi], ['A commercial proposal and draft agreement for review.', 'Đề xuất thương mại và dự thảo thỏa thuận để các bên xem xét.']);
  assert.deepEqual([process.labels.buyer.en, process.labels.output.en], ['Buyer', 'Expected output']);
  assert.match(process.note.en, /not a commitment that every trade goes through every step/);
});

test('the copy makes no unsupported claim, no guarantee, and carries no unreviewed Chinese text', () => {
  for (const [where, text] of all) {
    assert.deepEqual(claimsIn(text), [], `${where}: ${text}`);
    assert.doesNotMatch(text, /\bguarantee|absolute|seamless|end-to-end|tuyệt đối|bảo đảm|đảm bảo/i, where);
    // The proposed Chinese sentence awaits review by HMV's Chinese-speaking team: no Chinese characters are released.
    assert.doesNotMatch(text, /[㐀-鿿]/, where);
  }
  assert.equal(tradeSolutions.chinese.title.en, 'Direct Commercial Negotiation in Chinese');
  assert.equal(tradeSolutions.chinese.title.vi, 'Đàm phán thương mại trực tiếp bằng tiếng Trung');
  // Neither the buyer groups nor anything else names a customer, a contract or an office in China.
  assert.doesNotMatch(all.map(([, text]) => text).join('\n'), /our (clients|customers)|office in China|contracts? in China|khách hàng của chúng tôi/i);
  assert.match(tradeSolutions.audiences.intro.en, /designed for four kinds of buyer and partner/);
});

test('every destination is a page of the route contract or a published article, localized in both languages', () => {
  const known = new Set([...PAGES, ...PRODUCT_PATHS]);
  const paths = [
    ...tradeSolutions.audiences.items.map(a => a.href),
    ...tradeSolutions.evidence.links.map(l => l.href.split('#')[0]),
    '/contact', '/about',
  ];
  for (const path of paths) {
    assert.ok(known.has(path) || findArticle(path.replace('/blog/', '')), path);
    assert.ok(localizePath(path, 'vi').startsWith('/vi/'), path);
  }
  // The quality reference is the anchor of the cassava page's quality section.
  assert.ok(tradeSolutions.evidence.links.some(l => l.href === '/products/dried-cassava-chips#quality'));
});
