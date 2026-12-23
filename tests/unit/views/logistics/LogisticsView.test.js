// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { logisticsHub } from '@/data/logistics/logisticsServices';
import { LogisticsView } from '@/views/logistics/LogisticsView.jsx';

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
const render = lang => act(() => root.render(h(TestRouter, { path: lang === 'vi' ? '/vi/logistics' : '/logistics' }, h(LogisticsView, { lang }))));
const prefix = lang => (lang === 'vi' ? '/vi' : '');

test('the hub, in both languages: the brief hero, the expertise strip, four capabilities and the sections', async () => {
  for (const [lang, h1, cta] of [
    ['en', 'Logistics that supports international trade.', 'Request Shipment Assessment'],
    ['vi', 'Logistics đồng hành cùng thương mại quốc tế.', 'Gửi yêu cầu đánh giá vận chuyển'],
  ]) {
    await render(lang);
    assert.equal(container.querySelectorAll('h1').length, 1, lang);
    assert.equal(container.querySelector('h1').textContent, h1, lang);
    assert.deepEqual([...container.querySelectorAll('section[id]')].map(s => s.id), ['capabilities', 'who-does-what', 'service-modes', 'cross-border', 'trade-intelligence'], lang);
    assert.deepEqual([...container.querySelectorAll('.log-cap-card h2')].map(e => e.textContent), logisticsHub.capabilities.map(c => c.title[lang]), lang);
    assert.equal(container.querySelectorAll('.log-cap-card').length, 4);
    const strip = container.querySelector('.log-expertise');
    assert.ok(strip.textContent.includes(logisticsHub.expertise.figures[lang]) && strip.textContent.includes(logisticsHub.expertise.label[lang]), lang);
    assert.equal(strip.querySelector('a').getAttribute('href'), `${prefix(lang)}/about`, lang);
    // Both calls to action (hero and closing) are the logistics lane of the Contact page, in the page's language.
    const ctas = [...container.querySelectorAll('a[href*="/contact"]')].map(a => [a.getAttribute('href'), a.textContent]);
    assert.deepEqual(ctas, Array(2).fill([`${prefix(lang)}/contact?service=logistics`, cta]), lang);
    assert.ok(container.querySelector('.log-bottom-cta'), lang);
  }
});

// The five guides (three trade intelligence, two commercial intelligence) are linked, crawlable and in the page's
// language: each language links its own slug.
test('the Trade & Logistics Intelligence section links the five guides by their localized slug', async () => {
  await render('en');
  assert.deepEqual([...container.querySelectorAll('#trade-intelligence a')].map(a => a.getAttribute('href')), [
    '/blog/cargo-arrived-at-port-not-released', '/blog/demurrage-detention-storage-charges', '/blog/fob-vs-cif-buyer-guide',
    '/blog/comparing-agricultural-supplier-quotations', '/blog/negotiating-long-term-agricultural-supply-agreements',
  ]);
  await render('vi');
  assert.deepEqual([...container.querySelectorAll('#trade-intelligence a')].map(a => a.getAttribute('href')), [
    '/vi/tin-tuc/hang-ve-cang-chua-lay-duoc', '/vi/tin-tuc/phi-dem-det-storage', '/vi/tin-tuc/fob-va-cif-khac-nhau-the-nao',
    '/vi/tin-tuc/so-sanh-bao-gia-nha-cung-cap-nong-san', '/vi/tin-tuc/dam-phan-hop-dong-cung-ung-nong-san-dai-han',
  ]);
});

// The hub's one link to the corridor's own page: in the Vietnam–Cambodia section, in the page's language.
test('the cross-border section links the Vietnam–Cambodia consolidation page and Packaging & logistics', async () => {
  for (const [lang, text] of [['en', 'Vietnam–Cambodia LTL consolidation'], ['vi', 'Ghép hàng Việt Nam – Campuchia']]) {
    await render(lang);
    const links = [...container.querySelectorAll(`a[href="${prefix(lang)}/logistics/vietnam-cambodia-consolidation"]`)];
    assert.deepEqual(links.map(a => [a.closest('section').id, a.textContent]), [['cross-border', text]], lang);
    assert.ok(container.querySelector(`#cross-border a[href="${prefix(lang)}/packaging-logistics"]`), lang);
  }
});

// What the hub must not say: cargo categories, a network or certification, fleet, route coverage, timing, guarantees.
test('the hub states no restricted cargo, network membership, certification, fleet, border gate, transit time or guarantee', async () => {
  const UNSUPPORTED = /dangerous|nguy hiểm|chemical|hóa chất|IATA|IMDG|\bDG\b|JC ?Trans|GCP|credit protection|certif|accredit|fleet|đội xe|Bavet|Moc Bai|Mộc Bài|\d+\s*[-–]\s*\d+\s*(h|hours|giờ)|24\/7|zero-defect|guarantee|bảo đảm tuyệt đối|an toàn tuyệt đối|10,000|160\+/i;
  for (const lang of ['en', 'vi']) {
    await render(lang);
    assert.doesNotMatch(container.textContent, UNSUPPORTED, lang);
    assert.equal(container.querySelectorAll('img, button').length, 0, `${lang}: no photograph and no gallery`);
    assert.equal(container.querySelectorAll('a[href^="mailto:"]').length, 0, lang);
  }
});
