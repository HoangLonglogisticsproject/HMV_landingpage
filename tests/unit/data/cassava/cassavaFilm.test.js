import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { cassavaEvidence } from '@/data/cassava/cassavaEvidence.js';
import { cassavaFilm as film, filmFor, filmPlayerSrc } from '@/data/cassava/cassavaFilm.js';

const LANGS = ['en', 'vi', 'zh', 'ko'];

test('the film is the official HMV Supply Evidence episode: its video id, watch link, privacy-enhanced embed and 47 seconds', () => {
  assert.equal(film.id, 'oZl03QiNxLE');
  assert.equal(film.watchUrl, 'https://www.youtube.com/watch?v=oZl03QiNxLE');
  assert.equal(film.embedUrl, 'https://www.youtube-nocookie.com/embed/oZl03QiNxLE');
  assert.equal(film.title, 'Dried Cassava Chips Supply | From Sun-Drying to Bulk Handling | HMV Global');
  assert.equal(film.seconds, 47);
  assert.equal(cassavaEvidence.film, film, 'the evidence section shows this film');
});

test('the four chapters start where the film does, in order and inside it, with a title in every language', () => {
  assert.deepEqual(film.chapters.map(ch => [ch.id, ch.start]), [['sun-drying', 0], ['consolidation', 14], ['warehouse', 18], ['product', 29]]);
  const starts = film.chapters.map(ch => ch.start);
  assert.deepEqual(starts, [...starts].sort((a, b) => a - b));
  assert.ok(starts.every(second => Number.isInteger(second) && second >= 0 && second < film.seconds));
  for (const ch of film.chapters) for (const lang of LANGS) assert.ok(ch.title[lang].trim(), `${ch.id} ${lang}`);
  // The brief's English chapter names.
  assert.deepEqual(film.chapters.map(ch => ch.title.en), ['Natural sun-drying', 'Bulk consolidation', 'Warehouse handling', 'Product characteristics']);
});

test('the player address: the nocookie embed, the chapter second, autoplay on request, same-channel suggestions and the interface language', () => {
  const url = new URL(filmPlayerSrc(filmFor(film, 'zh'), 14));
  assert.equal(`${url.origin}${url.pathname}`, film.embedUrl);
  assert.deepEqual(Object.fromEntries(url.searchParams), { start: '14', autoplay: '1', rel: '0', playsinline: '1', hl: 'zh-CN' });
  // No other parameter: no API (`enablejsapi`), no origin or widget id, no cookie opt-in.
  assert.deepEqual([...url.searchParams.keys()].sort(), ['autoplay', 'hl', 'playsinline', 'rel', 'start']);
});

test('every language has the brief\'s copy; Chinese also says the film may not load, and nothing promises more than the film shows', () => {
  for (const lang of LANGS) {
    const c = film.copy[lang];
    for (const key of ['hl', 'eyebrow', 'title', 'text', 'meta', 'watch', 'youtube', 'play', 'chaptersLabel', 'qualification', 'scope']) assert.ok(c[key]?.trim(), `${lang}.${key}`);
    assert.match(c.eyebrow, /^HMV SUPPLY EVIDENCE \/ /, lang);
    // Real footage with the on-site sound: no narration or subtitles are claimed, in any language.
    assert.doesNotMatch(JSON.stringify(c), /narrat|subtitle|dubbed|字幕|配音|解说|자막|더빙|phụ đề|lồng tiếng|thuyết minh/i, lang);
    // No claim of a lot, a volume, a laboratory result, ownership or a delivery.
    assert.doesNotMatch(JSON.stringify(c), /guarantee|certified|HMV-owned|our (warehouse|factory)|bảo đảm|cam kết giao|保证|自有|보장|자체 소유/i, lang);
  }
  assert.deepEqual([film.copy.en.eyebrow, film.copy.en.title, film.copy.en.meta, film.copy.en.watch, film.copy.en.youtube], [
    'HMV SUPPLY EVIDENCE / EPISODE 01', 'From sun-drying to bulk supply', 'Actual footage · Natural on-site sound', 'Watch the film', 'Watch on YouTube',
  ]);
  assert.equal(film.copy.en.text, "Explore real footage of dried cassava chips and selected handling activities within HMV Global's supply network.");
  assert.equal(film.copy.en.qualification, 'Origin, specifications, available volumes and delivery conditions are confirmed for each commercial proposal.');
  assert.deepEqual([film.copy.vi.eyebrow, film.copy.vi.title, film.copy.vi.meta, film.copy.vi.watch, film.copy.vi.youtube], [
    'HMV SUPPLY EVIDENCE / TẬP 01', 'Từ phơi nắng tự nhiên đến tập kết nguồn hàng', 'Tư liệu thực tế · Âm thanh hiện trường', 'Xem video', 'Xem trên YouTube',
  ]);
  assert.equal(film.copy.vi.text, 'Khám phá hình ảnh thực tế về sắn lát khô và các hoạt động xử lý hàng trong mạng lưới cung ứng của HMV Global.');
  assert.equal(film.copy.vi.qualification, 'Nguồn gốc, quy cách, sản lượng khả dụng và điều kiện giao hàng được xác nhận theo từng phương án thương mại.');
  // The Chinese page says the film depends on the network and that nothing else does; no workaround is suggested.
  assert.match(film.copy.zh.network, /取决于.*网络.*不受影响/);
  assert.doesNotMatch(film.copy.zh.network, /VPN|翻墙|代理/);
  for (const lang of ['en', 'vi', 'ko']) assert.equal(film.copy[lang].network, undefined, lang);
  // Dried cassava chips, never starch: the Chinese and Korean product terms of the procurement pages.
  assert.match(film.copy.zh.text, /木薯干片/);
  assert.match(film.copy.ko.text, /타피오카 칩/);
  assert.doesNotMatch(JSON.stringify([film.copy.zh, film.copy.ko]), /淀粉|전분/);
});

test("a page carries the film in its own language only: no other language's words, and the Chinese network note on the Chinese page alone", () => {
  for (const lang of LANGS) {
    const view = filmFor(film, lang);
    assert.equal(view.lang, lang);
    assert.deepEqual(view.chapters.map(ch => [ch.id, ch.start, ch.title]), film.chapters.map(ch => [ch.id, ch.start, ch.title[lang]]), lang);
    assert.equal(view.title, film.copy[lang].title, 'the card heading, not the video title');
    assert.equal(view.playerTitle, film.title);
    assert.deepEqual([view.id, view.watchUrl, view.embedUrl, view.poster], [film.id, film.watchUrl, film.embedUrl, film.poster]);
    const json = JSON.stringify(view);
    for (const other of LANGS.filter(l => l !== lang)) {
      assert.ok(!json.includes(film.copy[other].title), `${lang} carries no ${other} heading`);
      assert.ok(!json.includes(film.copy[other].text), `${lang} carries no ${other} text`);
    }
    assert.equal(json.includes(film.copy.zh.network), lang === 'zh', lang);
  }
});

// The poster is a derivative of the channel's own thumbnail (1280 x 720, no metadata), approved by its Git blob id.
test('the poster is the approved optimized WebP, 16:9, without any metadata or original JPEG', () => {
  assert.match(film.poster.src, /cassava-supply-evidence-poster\.webp$/);
  assert.deepEqual([film.poster.width, film.poster.height], [1280, 720]);
  const file = readFileSync(new URL('../../../../src/assets/products/cassava-supply-evidence-poster.webp', import.meta.url));
  const blob = createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${file.length}\0`), file])).digest('hex');
  const { assets } = JSON.parse(readFileSync(new URL('../../../../scripts/approved-assets.json', import.meta.url), 'utf8'));
  assert.equal(assets['src/assets/products/cassava-supply-evidence-poster.webp'], blob);
  assert.equal(file.subarray(0, 4).toString(), 'RIFF');
  assert.equal(file.subarray(8, 12).toString(), 'WEBP');
  // No EXIF, XMP or ICC chunk in the RIFF container.
  assert.doesNotMatch(file.toString('latin1'), /EXIF|XMP |ICCP/);
});
