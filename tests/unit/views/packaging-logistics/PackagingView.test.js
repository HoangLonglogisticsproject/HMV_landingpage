// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { packagingCopy } from '@/data/logistics/operationalLogistics';
import { PackagingView } from '@/views/packaging-logistics/PackagingView.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});
const render = lang => act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi/packaging-logistics' : '/packaging-logistics' }, h(PackagingView, { lang }))));
const texts = selector => [...container.querySelectorAll(selector)].map(e => e.textContent);

test('the hero items and the three parts, in both languages', async () => {
  for (const lang of ['en', 'vi']) {
    const c = packagingCopy(lang);
    await render(lang);
    assert.deepEqual(texts('.pack-stat-item span'), c.stats.map(s => s.label), lang);
    for (const part of ['.pack-standards-section', '.pack-stages-section', '.pack-assurance-section']) assert.ok(container.querySelector(part), `${lang} ${part}`);
    assert.equal(container.querySelectorAll('.pack-card').length, c.standards.items.length, lang);
    assert.equal(container.querySelectorAll('.transport-stage-row').length, c.stages.items.length, lang);
    assert.equal(container.querySelectorAll('button button').length, 0, `${lang}: no button inside a gallery button`);
  }
});

test('a packaging photo opens in a modal dialog; Escape closes it and gives focus back', async () => {
  await render('vi');
  const thumb = container.querySelector('.pack-card-media');
  await act(() => thumb.click());
  const dialog = document.querySelector('[role="dialog"]');
  assert.equal(document.getElementById(dialog.getAttribute('aria-labelledby')).textContent, 'Packaging & Freight Evidence');
  assert.ok(dialog.querySelector('img'));
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Đóng cửa sổ');
  await act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  await act(() => new Promise(resolve => setTimeout(resolve, 10))); // the dialog gives focus back in a later task
  assert.ok(!document.querySelector('[role="dialog"]'));
  assert.ok(document.activeElement === thumb);
});

// The layout defects of PR #50 (UI-01…UI-08), in the markup the styles hang on. What only a browser can measure (the CTA gap and
// height, the hero's type size, the overlay inside its frame, no horizontal scroll) is asserted in tests/next/packaging.spec.js.
test('the hero: where the page sits, one h1, the supporting copy and the four specification items; heading levels do not skip', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.equal(container.querySelectorAll('h1').length, 1, lang);
    assert.equal(container.querySelector('h1').textContent, lang === 'vi' ? 'Đóng gói xuất khẩu và đóng hàng container' : 'Export packaging and container loading', lang);
    // Under the shared capability, not under a brand.
    assert.equal(container.querySelector('.pack-hero-section nav li:nth-child(2) a').getAttribute('href'), lang === 'vi' ? '/vi/supply-chain' : '/supply-chain', lang);
    assert.equal(container.querySelectorAll('.pack-stat-item').length, 4, lang);
    // The three parts and the closing call to action.
    assert.equal(container.querySelectorAll('h2').length, 4, lang);
    // 4 cards, 3 stages, what is agreed for every shipment and 3 capabilities: h3 under h2, no h4.
    assert.equal(container.querySelectorAll('h3').length, 11, lang);
    assert.equal(container.querySelectorAll('h4').length, 0, lang);
    // No legacy `section-pad` (its 90–112 px padding) and no clearance of the header on the page: the shared shell has it.
    assert.equal(container.querySelectorAll('.section-pad').length, 0, lang);
    assert.doesNotMatch(container.innerHTML, /nav-height/, lang);
  }
});

test('a card: its title, text and badge in reading order, no number (the four are not a sequence), the zoom icon in the photo frame', async () => {
  for (const lang of ['en', 'vi']) {
    const { items } = packagingCopy(lang).standards;
    await render(lang);
    const cards = [...container.querySelectorAll('.pack-card')];
    assert.equal(cards.length, 4, lang);
    cards.forEach((card, i) => {
      const body = card.querySelector('h3').parentElement;
      assert.deepEqual([...body.children].map(e => e.textContent), [items[i].title, items[i].text, items[i].badge], `${lang} ${i}`);
      const zoom = card.querySelector('.pack-card-media .pack-zoom-btn');
      assert.equal(zoom.getAttribute('aria-hidden'), 'true', `${lang} ${i}: decorative, never a nested control`);
    });
  }
});

test('a stage: the photograph first in the markup, its own check; what is agreed for every shipment listed once, a single checkmark per point', async () => {
  for (const lang of ['en', 'vi']) {
    const { stages } = packagingCopy(lang);
    await render(lang);
    const rows = [...container.querySelectorAll('.transport-stage-row')];
    assert.equal(rows.length, 3, lang);
    rows.forEach((row, i) => {
      assert.ok(row.firstElementChild.matches('.stage-media'), `${lang}: the photograph comes first, so a phone reads it first`);
      assert.equal(row.querySelector('.stage-content .stage-step-tag').textContent, stages.items[i].stage, lang);
      assert.deepEqual([...row.querySelectorAll('li')].map(li => li.textContent), [stages.items[i].check], lang);
    });
    assert.deepEqual(texts('.stage-checklist li'), stages.agreed, lang);
    // One decorative icon per item; the text carries no mark of its own.
    for (const li of container.querySelectorAll('.pack-stages-section li li, .stage-checklist li')) {
      assert.equal(li.querySelectorAll('svg').length, 1, lang);
      assert.doesNotMatch(li.textContent, /[✓✔]/, lang);
    }
  }
  // No legacy stylesheet paints a second check (`li::before`) or styles anything the page now does with utilities.
  const dir = 'src/styles/hmv'; // vitest runs from the repository root
  for (const file of readdirSync(dir)) assert.doesNotMatch(readFileSync(`${dir}/${file}`, 'utf8'), /✓|\.stage-|\.transport-stage|\.pack-/, file);
});

test('product protection: the paragraph, two calls to action to their own pages, and three capabilities each with an icon, a heading and a paragraph', async () => {
  for (const lang of ['en', 'vi']) {
    const { protection, closing } = packagingCopy(lang);
    await render(lang);
    // A freight and packaging quotation is a logistics inquiry (the Contact page's logistics lane, not the catalogue's
    // product inquiry), then the supply chain page, in the page's language.
    const ctas = [...container.querySelectorAll('[data-final-cta] a')];
    assert.deepEqual(ctas.map(a => a.textContent), [closing.quote, closing.supplyChain], lang);
    assert.deepEqual(ctas.map(a => a.getAttribute('href')), lang === 'vi' ? ['/vi/contact?service=logistics', '/vi/supply-chain'] : ['/contact?service=logistics', '/supply-chain'], lang);
    assert.ok(container.querySelector('.pack-assurance-section').textContent.includes(protection.text), lang);
    const items = [...container.querySelectorAll('.assurance-feature-box')];
    assert.deepEqual(items.map(li => li.querySelector('h3').textContent), protection.items.map(item => item.title), lang);
    assert.equal(items.length, 3, lang);
    // The page offers packaging to the buyer's specification, not an OEM or private-label (branded) programme.
    assert.doesNotMatch(container.textContent, /OEM|private[- ]label|thương hiệu riêng/i, lang);
    for (const li of items) {
      assert.equal(li.querySelectorAll('svg').length, 1, lang);
      assert.ok(li.querySelector('p').textContent.length > 20, lang);
    }
  }
});

// Natural Vietnamese capitalization (PR #50) and the one factual claim that was left (a protocol for every consignment).
test('Vietnamese headings are in sentence case; the standards paragraph no longer claims rigorous protocols, no risk and a 25-35 day route', async () => {
  await render('vi');
  assert.deepEqual(texts('h2').slice(0, 3), ['Quy chuẩn đóng gói bảo vệ đa tầng', 'Quy trình xếp dỡ và vận chuyển container', 'Bảo vệ giá trị sản phẩm trên đường đến thị trường']);
  assert.deepEqual(texts('.pack-card h3'), ['Đóng pallet xuất khẩu theo ISPM 15', 'Kiểm tra kích thước và trọng lượng', 'Đóng kiện carton trước khi xếp hàng', 'Đai buộc chịu lực và nhãn lô hàng']);
  // No x-ray screening and no fixed carton ply count: neither is evidenced for every shipment (claim register).
  assert.deepEqual(texts('.pack-card-badge'), ['Chuẩn ISPM 15 và màng co PE', 'Kiểm tra trước niêm phong', 'Carton và nẹp góc', 'Mã vạch và tem cảng đích']);
  assert.doesNotMatch(container.textContent, /soi chiếu|5-7 lớp|5–7 lớp/);
  assert.deepEqual(texts('.stage-step-tag'), ['Giai đoạn 1: Xếp dỡ cơ giới nội bộ', 'Giai đoạn 2: Đóng hàng vào container', 'Giai đoạn 3: Niêm phong chì và vận chuyển cảng biển']);
  const standards = container.querySelector('.pack-standards-section').textContent;
  assert.ok(standards.includes('Quy cách đóng gói được lựa chọn theo đặc điểm sản phẩm, điều kiện vận chuyển và yêu cầu đã thống nhất với người mua nhằm hạn chế rủi ro trong quá trình xếp dỡ và vận chuyển.'));
  assert.doesNotMatch(standards, /nghiêm ngặt|triệt tiêu|25–35|25-35 ngày/);
  await render('en');
  const en = container.querySelector('.pack-standards-section').textContent;
  assert.ok(en.includes('Packaging specifications are selected according to product characteristics, transport conditions and agreed buyer requirements, with the aim of reducing handling and transit risks.'));
  assert.doesNotMatch(en, /rigorous|eliminating|25-35|25–35 day|intercontinental/);
  assert.deepEqual(texts('.pack-card h3').slice(0, 1), ['Export palletizing to ISPM 15']);
});

// The factual-accuracy corrections (PR #49): no guarantee, fleet, round-the-clock operation, invented percentage or
// operated route; packing, monitoring, handling and equipment are described as arranged for each shipment, and the
// figures read in the page's language.
test('no guarantee, fleet, 24/7 operation, invented figure or operated route, in both languages', async () => {
  for (const [lang, unsupported, values] of [
    ['en', /guarantee|24\/7|100%|0\.02%|fleet|autonomous|seamless|IoT|\b(LAX|RTM|HAM)\b|45G1|40HC|night-shift|overnight/i, ['Pallet', 'Specification', 'Reefer', 'Container']],
    ['vi', /cam kết hàng|tuyệt đối|bảo đảm|đảm bảo|24\/7|100%|0[.,]02%|đội xe|đoàn xe|xuyên đêm|\b(LAX|RTM|HAM)\b|45G1|40HC/i, ['Pallet', 'Quy cách', 'Hàng lạnh', 'Container']],
  ]) {
    await render(lang);
    assert.doesNotMatch(container.textContent, unsupported, lang);
    assert.deepEqual(texts('.pack-stat-item strong'), values, lang);
    assert.ok(texts('.pack-stat-item span').includes(lang === 'en' ? 'Equipment selected according to the shipment' : 'Thiết bị lựa chọn theo từng lô hàng'), lang);
  }
});
