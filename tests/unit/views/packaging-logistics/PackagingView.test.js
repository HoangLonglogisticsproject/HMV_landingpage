// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { packagingData } from '@/data/logistics/operationalLogistics';
import { PackagingView } from '@/views/packaging-logistics/PackagingView.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
// jsdom has HTMLDialogElement but not showModal() or close(); the browser tests use the real ones.
HTMLDialogElement.prototype.showModal = function showModal() {
  this.open = true;
};
HTMLDialogElement.prototype.close = function close() {
  this.open = false;
};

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

test('the hero figures and the three parts, in both languages', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.deepEqual(texts('.pack-stat-item span'), packagingData.stats.map(s => (lang === 'vi' ? s.labelVi : s.labelEn)), lang);
    for (const part of ['.pack-standards-section', '.pack-stages-section', '.pack-assurance-section']) assert.ok(container.querySelector(part), `${lang} ${part}`);
    assert.equal(container.querySelectorAll('.pack-card').length, packagingData.standards.length, lang);
    assert.equal(container.querySelectorAll('.transport-stage-row').length, packagingData.transportStages.length, lang);
    assert.equal(container.querySelectorAll('button button').length, 0, `${lang}: no button inside a gallery button`);
  }
});

test('a packaging photo opens in a modal dialog; Escape closes it and gives focus back', async () => {
  await render('vi');
  const thumb = container.querySelector('.pack-card-media');
  await act(() => thumb.click());
  const dialog = container.querySelector('dialog.pack-lightbox');
  assert.ok(dialog.open);
  assert.equal(dialog.getAttribute('aria-label'), 'Packaging & Freight Evidence');
  assert.equal(document.activeElement.getAttribute('aria-label'), 'Đóng cửa sổ');
  await act(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })));
  assert.equal(container.querySelector('dialog'), null);
  assert.equal(document.activeElement, thumb);
});

// The layout defects of PR #50 (UI-01…UI-08), in the markup the styles hang on. What only a browser can measure (the CTA gap and
// height, the hero's type size, the overlay inside its frame, no horizontal scroll) is asserted in tests/next/packaging.spec.js.
test('the hero: one h1 with its two parts, a badge, the supporting copy and the four specification items; heading levels do not skip', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.equal(container.querySelectorAll('h1').length, 1, lang);
    assert.equal(container.querySelector('h1').textContent, lang === 'vi' ? 'Quy cách đóng gói chuẩn quốc tế và vận chuyển container xuất khẩu' : 'Export-Grade Packaging Standards & High-Cube Container Freight', lang);
    assert.equal(container.querySelectorAll('.pack-hero-section h1 span').length, 1, lang);
    assert.equal(container.querySelectorAll('.pack-stat-item').length, 4, lang);
    assert.equal(container.querySelectorAll('h2').length, 3, lang);
    // 4 cards, 3 stages and 3 capabilities: h3 under h2, no h4.
    assert.equal(container.querySelectorAll('h3').length, 10, lang);
    assert.equal(container.querySelectorAll('h4').length, 0, lang);
    // No legacy `section-pad` (its 90–112 px padding) and no clearance of the header on the page: the shared shell has it.
    assert.equal(container.querySelectorAll('.section-pad').length, 0, lang);
    assert.doesNotMatch(container.innerHTML, /nav-height/, lang);
  }
});

test('a card: its badge and its number are two separate elements in one metadata row, and the zoom icon is in the photo frame', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const cards = [...container.querySelectorAll('.pack-card')];
    assert.equal(cards.length, 4, lang);
    cards.forEach((card, i) => {
      const meta = card.querySelector('.pack-card-meta');
      assert.deepEqual([...meta.children].map(e => e.className.split(' ')[0]), ['pack-card-badge', 'pack-card-num'], `${lang} ${i}`);
      assert.equal(meta.querySelector('.pack-card-num').textContent, `0${i + 1}`, `${lang} ${i}`);
      assert.equal(meta.querySelector('.pack-card-badge').textContent, lang === 'vi' ? packagingData.standards[i].badgeVi : packagingData.standards[i].badgeEn, `${lang} ${i}`);
      // The metadata row is the first thing of the body, before the title: no text of the badge runs into the number.
      assert.ok(meta.nextElementSibling.matches('h3'), `${lang} ${i}`);
      const zoom = card.querySelector('.pack-card-media .pack-zoom-btn');
      assert.equal(zoom.getAttribute('aria-hidden'), 'true', `${lang} ${i}: decorative, never a nested control`);
    });
  }
});

test('a stage: a single checkmark per point, the overlay and the tag inside the stage, the photograph first in the markup', async () => {
  for (const lang of ['en', 'vi']) {
    await render(lang);
    const rows = [...container.querySelectorAll('.transport-stage-row')];
    assert.equal(rows.length, 3, lang);
    for (const row of rows) {
      assert.ok(row.firstElementChild.matches('.stage-media'), `${lang}: the photograph comes first, so a phone reads it first`);
      const items = [...row.querySelectorAll('.stage-checklist li')];
      assert.equal(items.length, 3, lang);
      // One decorative icon per item; the text carries no mark of its own.
      for (const li of items) {
        assert.equal(li.querySelectorAll('svg').length, 1, lang);
        assert.doesNotMatch(li.textContent, /[✓✔]/, lang);
      }
      assert.ok(row.querySelector('.stage-media .stage-stat-pill strong').textContent.length > 0, lang);
      assert.ok(row.querySelector('.stage-content .stage-step-tag').textContent.length > 0, lang);
    }
  }
  // The legacy stylesheet no longer paints a second check (`li::before`), nor styles anything the page now does with utilities.
  const css = readFileSync('src/styles/hmv/52-packaging-logistics.css', 'utf8'); // vitest runs from the repository root
  assert.doesNotMatch(css, /::before|✓|\.stage-|\.transport-stage|\.pack-card|\.pack-grid|\.pack-hero|\.pack-stat|\.pack-assurance|\.pack-logistics-page|\.pack-badge/);
  assert.match(css, /\.pack-lightbox\b/);
});

test('product protection: the paragraph, two calls to action to their own pages, and three capabilities each with an icon, a heading and a paragraph', async () => {
  for (const [lang, features, buttons] of [
    ['en', ['Temperature Recording', 'Container Trucking to Port', 'Custom Packaging Solutions'], ['Request Freight & Packaging Quotation', 'Explore Complete Supply Chain']],
    ['vi', ['Ghi nhận nhiệt độ', 'Vận tải container ra cảng', 'Giải pháp đóng gói theo yêu cầu'], ['Yêu cầu báo giá và quy cách vận chuyển', 'Xem toàn bộ chuỗi cung ứng']],
  ]) {
    await render(lang);
    const card = container.querySelector('.pack-assurance-card');
    // A freight and packaging quotation is a logistics inquiry (the Contact page's logistics lane, not the catalogue's
    // product inquiry), then the supply chain page, in the page's language.
    const ctas = [...card.querySelectorAll('.assurance-actions a')];
    assert.deepEqual(ctas.map(a => a.textContent), buttons, lang);
    assert.deepEqual(ctas.map(a => a.getAttribute('href')), lang === 'vi' ? ['/vi/contact?service=logistics', '/vi/supply-chain'] : ['/contact?service=logistics', '/supply-chain'], lang);
    // The group wraps, 12 px between its buttons; each is at least 44 px high and wraps its label instead of overflowing.
    const group = card.querySelector('.assurance-actions').className;
    assert.match(group, /\bflex-wrap\b/);
    assert.match(group, /\bgap-3\b/);
    for (const a of ctas) assert.match(a.className, /\bmin-h-11\b[\s\S]*\bwhitespace-normal\b/, lang);
    const items = [...card.querySelectorAll('.assurance-feature-box')];
    assert.deepEqual(items.map(li => li.querySelector('h3').textContent), features, lang);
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
  assert.deepEqual(texts('h2'), ['Quy chuẩn đóng gói bảo vệ đa tầng', 'Quy trình xếp dỡ và vận chuyển container', 'Bảo vệ giá trị sản phẩm từ nông trại đến thị trường toàn cầu']);
  assert.deepEqual(texts('.pack-card h3'), packagingData.standards.map(s => s.titleVi));
  // No x-ray screening and no fixed carton ply count: neither is evidenced for every shipment (claim register).
  assert.deepEqual(texts('.pack-card-badge'), ['Chuẩn ISPM 15 và màng co PE', 'Kiểm tra trước niêm phong', 'Carton và nẹp góc', 'Mã vạch và tem cảng đích']);
  assert.doesNotMatch(container.textContent, /soi chiếu|5-7 lớp|5–7 lớp/);
  assert.deepEqual(texts('.stage-step-tag'), ['Giai đoạn 1: Xếp dỡ cơ giới nội bộ', 'Giai đoạn 2: Đóng hàng vào container', 'Giai đoạn 3: Niêm phong chì và vận chuyển cảng biển']);
  assert.deepEqual(texts('.pack-card h3').slice(0, 1), ['Tiêu chuẩn đóng pallet xuất khẩu (ISPM 15)']);
  const standards = container.querySelector('.pack-standards-section').textContent;
  assert.ok(standards.includes('Quy cách đóng gói được lựa chọn theo đặc điểm sản phẩm, điều kiện vận chuyển và yêu cầu đã thống nhất với người mua nhằm hạn chế rủi ro trong quá trình xếp dỡ và vận chuyển.'));
  assert.doesNotMatch(standards, /nghiêm ngặt|triệt tiêu|25–35|25-35 ngày/);
  await render('en');
  const en = container.querySelector('.pack-standards-section').textContent;
  assert.ok(en.includes('Packaging specifications are selected according to product characteristics, transport conditions and agreed buyer requirements, with the aim of reducing handling and transit risks.'));
  assert.doesNotMatch(en, /rigorous|eliminating|25-35|25–35 day|intercontinental/);
  assert.deepEqual(texts('.pack-card h3').slice(0, 1), ['Export Palletizing Standards (ISPM 15)']);
});

// The factual-accuracy corrections (PR #49): no guarantee, fleet, round-the-clock operation, invented percentage or
// operated route; packing, monitoring, handling and equipment are described as arranged for each shipment, and the
// figures read in the page's language.
test('no guarantee, fleet, 24/7 operation, invented figure or operated route, in both languages', async () => {
  for (const [lang, unsupported, values] of [
    ['en', /guarantee|24\/7|100%|0\.02%|fleet|autonomous|seamless|IoT|\b(LAX|RTM|HAM)\b|45G1|40HC|night-shift|overnight/i, ['Pallet', 'Spec', 'Reefer', 'Container']],
    ['vi', /cam kết hàng|tuyệt đối|bảo đảm|đảm bảo|24\/7|100%|0[.,]02%|đội xe|đoàn xe|xuyên đêm|\b(LAX|RTM|HAM)\b|45G1|40HC/i, ['Pallet', 'Quy cách', 'Hàng lạnh', 'Container']],
  ]) {
    await render(lang);
    assert.doesNotMatch(container.textContent, unsupported, lang);
    assert.deepEqual(texts('.pack-stat-item strong'), values, lang);
    assert.ok(texts('.pack-stat-item span').includes(lang === 'en' ? 'Equipment selected according to the shipment' : 'Thiết bị lựa chọn theo từng lô hàng'), lang);
  }
});
