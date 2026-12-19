import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'vitest';
import assert from 'node:assert/strict';
import { PRODUCT_ID, SEGMENTS, passionFruitMeta, passionFruitPages, segmentPath } from '@/data/passion-fruit/passionFruitPages.js';
import { passionFruitMedia } from '@/data/passion-fruit/passionFruitMedia.js';
import { claimsIn } from '@/data/unsupportedClaims.js';

const flat = value => (value && typeof value === 'object' ? Object.values(value).flatMap(flat) : [value]).filter(v => typeof v === 'string');

test('the copy, the metadata, the captions and the image descriptions make no claim HMV cannot document', () => {
  for (const lang of ['en', 'vi']) {
    for (const [where, tree] of [['pages', passionFruitPages[lang]], ['media', Object.values(passionFruitMedia).map(m => [m.alt[lang], m.caption[lang]])]]) {
      for (const text of flat(tree)) assert.deepEqual(claimsIn(text), [], `${lang} ${where}: ${text}`);
    }
  }
});

test('the guard catches what it is for, and lets a page say what it does not offer', () => {
  for (const text of ['Certified organic passion fruit', 'USDA Organic and GLOBALG.A.P.', 'Brix 16', 'Grade A fruit', 'From $4 per kg', 'Our farms in Dong Nai',
    'Trusted by leading hotels', 'MOQ 500 kg', 'Guaranteed delivery in 14 days', 'Hữu cơ', '10 MT per month capacity']) {
    assert.notDeepEqual(claimsIn(text), [], text);
  }
  for (const text of ['HMV does not publish prices, price tiers or margins on this page.', 'No fixed Brix is promised.', 'Packaging arrangements are subject to buyer requirements.',
    'Fresh whole golden passion fruit', 'Not confirmed HMV packaging', 'Delivery is arranged according to the agreement.', 'No guarantee is given on this page.']) {
    assert.deepEqual(claimsIn(text), [], text);
  }
});

// The Foodservice and Retail pages speak as a supplier: no sentence about what the page leaves out, no review of the images or of
// HMV's own packaging. What an image is stays in its short caption; provenance and rights are in docs/architecture/PASSION_FRUIT.md.
test('the Foodservice and Retail copy has no internal or defensive wording', () => {
  const internal = /this page (does|is|has)|not published here|(không|chưa) (nêu|công bố|niêm yết)|trang này không|official (or manufactured )?HMV|chính thức của HMV|not HMV packaging|không phải bao bì|AI-generated|do AI tạo|private-label|nhãn riêng|không đại diện|market references|tham khảo thị trường/i;
  for (const lang of ['en', 'vi']) {
    for (const segment of ['foodservice', 'retail']) {
      for (const text of flat(passionFruitPages[lang][segment])) assert.doesNotMatch(text, internal, `${lang} ${segment}: ${text}`);
    }
    for (const key of ['premiumPackaging', 'nets', 'foodserviceHero', 'foodservicePulp', 'refinedDessert', 'signatureDrinks', 'luxuryCulinary']) {
      assert.doesNotMatch(passionFruitMedia[key].caption[lang], internal, `${lang} ${key}`);
      assert.ok(passionFruitMedia[key].caption[lang].length <= 70, `${lang} ${key} caption is short`);
    }
  }
});

test('the Retail packaging section: the approved commercial copy, three points and the Trade Desk call to action', () => {
  const { packaging } = passionFruitPages.en.retail;
  assert.equal(packaging.title, 'Tailored to Your Distribution Channel');
  assert.deepEqual(packaging.items.map(i => i.title), ['Product Protection', 'Packaging Requirements', 'Retail Presentation']);
  assert.equal(packaging.cta, 'Discuss Your Supply Requirements');
  assert.equal(passionFruitPages.vi.retail.packaging.title, 'Phù hợp với từng kênh phân phối');
  assert.equal(passionFruitPages.vi.retail.packaging.cta, 'Trao đổi quy cách cung ứng');
  assert.equal(passionFruitPages.en.retail.faq.items[0].title, 'What does HMV supply to retail partners?');
  assert.equal(passionFruitPages.vi.retail.faq.items[0].title, 'HMV cung ứng dòng sản phẩm nào cho đối tác bán lẻ?');
  // The packaging image is labelled as an illustration on the page, in both languages.
  assert.match(passionFruitMedia.premiumPackaging.caption.en, /illustration/i);
  assert.match(passionFruitMedia.premiumPackaging.caption.vi, /minh họa/i);
});

test('every segment has complete English and Vietnamese copy, the same shape in both, and its own path and metadata', () => {
  const shape = tree => (tree && typeof tree === 'object' ? Object.keys(tree).map(k => `${k}:${shape(tree[k])}`).join(',') : typeof tree);
  for (const segment of SEGMENTS) {
    assert.equal(shape(passionFruitPages.en[segment]), shape(passionFruitPages.vi[segment]), segment);
    for (const text of flat(passionFruitPages.vi[segment])) assert.ok(text.trim() !== '', segment);
  }
  assert.equal(new Set(SEGMENTS.map(s => segmentPath(s))).size, 3);
  assert.equal(segmentPath('export'), `/products/${PRODUCT_ID}`);
  for (const lang of ['en', 'vi']) assert.equal(new Set(SEGMENTS.map(s => passionFruitMeta(lang, s).title)).size, 3, lang);
});

test('no image description or caption turns a file name into a claim', () => {
  for (const { alt, caption } of Object.values(passionFruitMedia)) {
    for (const lang of ['en', 'vi']) assert.doesNotMatch(`${alt[lang]} ${caption[lang]}`, /organic|hữu cơ|certif|chứng nhận/i);
  }
});

// The production build must not need the untracked originals: the data imports WebP derivatives only, each present on disk
// and tracked by Git, so a clean checkout has them.
test('every image the pages import is a tracked WebP derivative; no original is imported', () => {
  const root = path.resolve(import.meta.dirname, '../../../..');
  const imports = [...fs.readFileSync(path.join(root, 'src/data/passion-fruit/passionFruitMedia.js'), 'utf8').matchAll(/from '@\/assets\/(passion-fruit\/[^']+)'/g)].map(m => m[1]);
  assert.ok(imports.length >= 16);
  for (const file of imports) {
    assert.match(file, /^passion-fruit\/production\/(shared\/(product|farming|operations|packaging)|foodservice|retail)\/[a-z0-9-]+\.webp$/, file);
    const relative = `src/assets/${file}`;
    assert.ok(fs.existsSync(path.join(root, relative)), `${relative} exists`);
    assert.equal(execFileSync('git', ['ls-files', relative], { cwd: root }).toString().trim(), relative, `${relative} is tracked`);
  }
});

// Reads every file under src/: slow on a cold or networked disk, so more than the default 5 s.
test('nothing in the source tree reaches into the private originals, and no loose image is left in the passion fruit folder root', { timeout: 30_000 }, () => {
  const root = path.resolve(import.meta.dirname, '../../../..');
  const files = fs.readdirSync(path.join(root, 'src'), { recursive: true }).filter(f => /\.(jsx?|tsx?|css)$/.test(f));
  assert.ok(files.length > 100);
  const stale = files.filter(f => /passion-fruit\/(private-sources|[^/'"]+\.(webp|png|jpe?g))/i.test(fs.readFileSync(path.join(root, 'src', f), 'utf8')));
  assert.deepEqual(stale, []);
  const folder = path.join(root, 'src/assets/passion-fruit');
  assert.deepEqual(fs.readdirSync(folder, { withFileTypes: true }).filter(e => e.isFile()).map(e => e.name), []);
});
