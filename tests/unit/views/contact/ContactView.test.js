// @vitest-environment jsdom
import { afterEach, beforeEach, test } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { Footer } from '@/components/layout/Footer';
import { companyFacts, corporateLabels } from '@/data/company/companyFacts';
import { contactPage } from '@/data/contactPage';
import { OPEN_TRADE_DESK } from '@/features/trade-desk/open';
import { ContactView } from '@/views/contact/ContactView.jsx';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let root, container;
beforeEach(() => {
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});
const render = (element, path = '/contact') => act(async () => root.render(h(TestRouter, { path }, element)));
const $ = selector => container.querySelector(selector);
/** True when `a` comes before `b` in the document. */
const before = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

for (const lang of ['en', 'vi']) {
  const c = contactPage[lang];
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;

  test(`${lang}: the heading, then the form with its services first, the Trade Desk, the corporate identity and the management contact`, async () => {
    await render(h(ContactView, { lang }), lang === 'vi' ? '/vi/contact' : '/contact');
    assert.deepEqual([...container.querySelectorAll('h1')].map(e => e.textContent), [c.title]);
    assert.equal($('h1 + p').textContent, c.lead);
    const order = [$('h1'), $('form'), $('form [role="radiogroup"]'), $('#trade-desk-title'), $('#corporate-title'), $('#corporate-title').closest('section').querySelector('a[href^="mailto:"]')];
    order.forEach((element, i) => { assert.ok(element, String(i)); if (i) assert.ok(before(order[i - 1], element), `step ${i}`); });
    // One heading per level of the page: no form is nested in another and the corporate block is not an inquiry form.
    assert.equal(container.querySelectorAll('form form').length, 0);
    assert.equal($('#corporate-title').closest('section').querySelectorAll('form, input, button').length, 0);
  });

  test(`${lang}: the corporate information is the register's: two distinct addresses, the tax ID, a neutral management contact`, async () => {
    await render(h(ContactView, { lang }), lang === 'vi' ? '/vi/contact' : '/contact');
    const block = $('#corporate-title').closest('section');
    const text = block.textContent;
    assert.equal($('#corporate-title').textContent, corporateLabels.title[lang]);
    for (const fact of [legalName[lang], `${corporateLabels.taxId[lang]}: ${taxId}`, operatingOffice.address[lang], registeredAddress.address[lang], managementContact.label[lang], managementContact.email, managementContact.phone]) {
      assert.ok(text.includes(fact), fact);
    }
    assert.deepEqual([...block.querySelectorAll('dt')].map(e => e.textContent), [corporateLabels.operatingOffice[lang], corporateLabels.registeredAddress[lang]]);
    assert.ok(!/warehouse|kho\b|facility/i.test(text));
    // The management contact is plain, subdued text links: no title is inferred, no button, no call to action.
    const links = [...block.querySelectorAll('a')];
    assert.deepEqual(links.map(a => a.getAttribute('href')), [`mailto:${managementContact.email}`, 'tel:+84389335577']);
    assert.ok(links.every(a => !/Call|Email|WhatsApp|Gọi|Nhắn/i.test(a.textContent)));
    assert.doesNotMatch(text, /Chairman|Director|Manager|Chủ tịch|Giám đốc|Tổng giám/);
  });

  test(`${lang}: the Trade Desk card describes the assisted path for agricultural and sourcing requests and opens the desk from the Contact page`, async () => {
    await render(h(ContactView, { lang }), lang === 'vi' ? '/vi/contact' : '/contact');
    const card = $('#trade-desk-title').closest('section');
    assert.equal(card.querySelector('h2').textContent, 'HMV Trade Desk');
    assert.equal(card.querySelector('p').textContent, c.tradeDesk.text);
    assert.doesNotMatch(card.textContent, /\b(four|bốn|4)\b|\bAI\b/);
    const opened = [];
    const listen = event => opened.push(event.detail);
    window.addEventListener(OPEN_TRADE_DESK, listen);
    await act(async () => card.querySelector('button').click());
    window.removeEventListener(OPEN_TRADE_DESK, listen);
    assert.equal(card.querySelector('button').textContent, c.tradeDesk.cta);
    assert.deepEqual(opened, [{ source: 'contact_trade_desk' }]);
  });
}

test('the page offers no sales mailbox, telephone, WhatsApp or Zalo link: inquiries go through the forms', async () => {
  await render(h(ContactView, { lang: 'en' }));
  const hrefs = [...container.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  assert.deepEqual(hrefs.filter(href => /^(mailto|tel|sms):|wa\.me|zalo/.test(href)), [`mailto:${companyFacts.managementContact.email}`, 'tel:+84389335577']);
  assert.doesNotMatch(container.textContent, /support@|909|Hotline|hmvglobal\.com/);
});

test('the footer states the register: legal name, tax ID, both addresses told apart, the management contact; the map is the operating office', async () => {
  await render(h(Footer, { lang: 'en' }));
  const text = $('footer').textContent;
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;
  for (const fact of [legalName.en, `Tax ID: ${taxId}`, `Operating Office: ${operatingOffice.address.en}`, `Registered Address: ${registeredAddress.address.en}`, managementContact.email, managementContact.phone]) {
    assert.ok(text.includes(fact), fact);
  }
  const map = new URL($('footer iframe').getAttribute('src'));
  assert.equal(map.searchParams.get('q'), operatingOffice.mapQuery);
  assert.ok(!map.searchParams.get('q').includes('Le Thanh Ton'));
  assert.deepEqual([...$('footer').querySelectorAll('a[href^="mailto:"], a[href^="tel:"]')].map(a => a.getAttribute('href')), [`mailto:${managementContact.email}`, 'tel:+84389335577']);
  assert.ok($('footer a[href="/contact"]'));
  await render(h(Footer, { lang: 'vi' }), '/vi');
  assert.ok($('footer').textContent.includes(`${corporateLabels.operatingOffice.vi}: ${operatingOffice.address.vi}`));
  assert.ok($('footer').textContent.includes(legalName.vi));
});

test('the needs the form does not take: links before it, a gift sender, a buyer and a U.S. supplier told apart; none, no line', async () => {
  const others = [{ id: 'gift', to: '/a' }, { id: 'importBuyer', to: '/b' }, { id: 'importSupplier', to: '/b#partners' }];
  await render(h(ContactView, { lang: 'vi', others }), '/vi/contact');
  const c = contactPage.vi.others;
  const nav = $(`nav[aria-label="${c.title}"]`);
  assert.deepEqual([...nav.querySelectorAll('a')].map(a => [a.textContent, a.getAttribute('href')]), [[c.gift, '/vi/a'], [c.importBuyer, '/vi/b'], [c.importSupplier, '/vi/b#partners']]);
  assert.ok(before(nav, $('form')));
  await render(h(ContactView, { lang: 'vi' }), '/vi/contact');
  assert.equal($(`nav[aria-label="${c.title}"]`), null);
});
