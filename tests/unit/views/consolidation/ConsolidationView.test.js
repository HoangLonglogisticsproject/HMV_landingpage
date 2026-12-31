// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { CONSENT_VERSION } from '@/features/inquiries/consentText.js';
import { act, createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { TestRouter } from '../../../support/TestRouter';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation';
import { createInquiryMailto, hasEmailDraft } from '@/features/inquiries/inquiry';
import { sendInquiry } from '@/lib/inquiry';
import { ConsolidationView } from '@/views/consolidation/ConsolidationView.jsx';
import { ENDPOINT } from '@/features/route-assessment/forms.js';

vi.mock('@/lib/inquiry', () => ({ sendInquiry: vi.fn(), contactChannels: {} }));
vi.mock('@/features/inquiries/inquiry', () => ({ createInquiryMailto: vi.fn(() => '#email-draft'), hasEmailDraft: vi.fn(() => true) }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
vi.setConfig({ testTimeout: 20_000 });

let root, container;
beforeEach(() => {
  sendInquiry.mockReset();
  window.dataLayer = [];
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  await act(() => root.unmount());
  container.remove();
});
const render = lang => act(() => root.render(h(TestRouter, null, h('main', null, h(ConsolidationView, { lang })))));
const $ = selector => container.querySelector(selector);
const SECTIONS = ['audience', 'when-to-consolidate', 'workflow', 'corridor', 'shipment-information', 'boundaries', 'faq', 'route-assessment'];

for (const lang of ['en', 'vi']) {
  const c = vnCambodiaConsolidation[lang];
  test(`${lang}: one h1; every section in page order, named by its heading; the service page of HMV Global Logistics`, async () => {
    await render(lang);
    assert.deepEqual([...container.querySelectorAll('h1')].map(e => e.textContent), [c.hero.h1]);
    const sections = [...container.querySelectorAll('main section')];
    // The hero comes first and the closing call to action last; only the sections something links to have an anchor.
    assert.deepEqual(sections.map(s => s.id), ['', ...SECTIONS, '']);
    for (const s of sections) assert.equal($(`#${s.getAttribute('aria-labelledby')}`).closest('section'), s, s.id);
    assert.deepEqual([...container.querySelectorAll('nav li')].map(li => li.textContent), [lang === 'vi' ? 'Trang chủ' : 'Home', 'HMV Global Logistics', c.hero.crumb]);
    assert.ok($('a[href="/logistics"]'));
    assert.ok($('a[href="/logistics#cross-border"]'));
    // The page's one conversion is the form; what is not a Vietnam–Cambodia shipment goes to the logistics lane.
    assert.equal($('h1').closest('section').querySelector('a[href^="#"]').getAttribute('href'), '#route-assessment');
    assert.equal($('[data-final-cta] a').getAttribute('href'), '/contact?service=logistics');
    // The approved workflow, in order; questions closed, answers in the HTML.
    assert.deepEqual([...container.querySelectorAll('#workflow li h3')].map(e => e.textContent), c.workflow.steps.map(s => s.title));
    assert.equal(c.workflow.steps.length, 9);
    assert.equal(container.querySelectorAll('#faq details').length, c.faq.items.length);
    assert.equal($('#faq details[open]'), null);
    // The form: every field labelled, the optional ones said to be.
    for (const field of ['origin', 'destination', 'cargo', 'volume', 'frequency', 'notes', 'company', 'name', 'email', 'phone']) {
      const input = $(`[name="${field}"]`);
      assert.equal($(`label[for="${input.id}"]`).firstChild.textContent, c.form.labels[field], field);
    }
    assert.ok($('label[for$="-frequency"]').textContent.includes(c.form.optional));
  });

  test(`${lang}: road LTL arranged within the HMV ecosystem; Cambodia confirmed per shipment; customs lodged by the licensed party; three roles told apart`, async () => {
    await render(lang);
    const text = container.textContent;
    // Not a CFS–CFS service, and no HMV warehouse or CFS is asserted.
    assert.match(text, /LTL/);
    assert.doesNotMatch(text, /\bCFS\b/);
    // The approved wording of the service; nothing is handed to an unnamed "partner execution".
    assert.match(text, lang === 'en'
      ? /HMV arranges road-based LTL consolidation between Vietnam and Cambodia within the HMV ecosystem\. Pickup, border formalities and delivery arrangements in Cambodia are confirmed for each shipment\./
      : /HMV tổ chức ghép hàng lẻ bằng đường bộ giữa Việt Nam và Campuchia trong hệ sinh thái HMV\. Phương án nhận hàng, cửa khẩu, thủ tục hải quan và giao hàng tại Campuchia được xác nhận theo từng lô\./);
    assert.doesNotMatch(text, /partner execution|partners that execute|đối tác thực hiện|khâu thực hiện tại biên giới và đối tác/i);
    // Customs: HMV organises and prepares the documents; the declarations are lodged by the party licensed to do so.
    assert.match($('#faq').textContent, lang === 'en'
      ? /HMV organises the shipment and prepares its documents with you\. The customs declarations, on the Vietnamese and the Cambodian side, are lodged by the party licensed to do so/
      : /HMV tổ chức lô hàng và cùng bạn chuẩn bị hồ sơ\. Việc khai báo hải quan, phía Việt Nam và phía Campuchia, do đơn vị có chức năng thực hiện/);
    assert.doesNotMatch(text, /formalities are prepared and carried out within the HMV ecosystem|do hệ sinh thái HMV chuẩn bị và thực hiện/);
    assert.match($('#boundaries').textContent, lang === 'en'
      ? /the contracting party, the invoicing party and the operating service provider may differ/
      : /bên ký hợp đồng, bên xuất hóa đơn và đơn vị vận hành dịch vụ có thể khác nhau/);
    assert.doesNotMatch(text, /same owner|chủ sở hữu|hoang ?long|hoàng long/i);
  });
}

/** Types into a field the way a person does: React sees the input event. */
const type = (name, value) => {
  const input = $(`[name="${name}"]`);
  const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(input), 'value').set;
  setter.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
};
async function fill() {
  await act(() => {
    for (const [name, value] of Object.entries({ origin: 'Binh Duong', destination: 'Phnom Penh', cargo: 'Cartons of parts', volume: '2 CBM', company: 'Factory Co', email: 'ops@factory.example' })) type(name, value);
    $('[role="checkbox"]').click();
  });
}
const submit = () => act(() => $('form button[type="submit"]:last-of-type').click());

test('an empty request is not sent: each required field and the consent show their error, the first focused', async () => {
  await render('en');
  await submit();
  assert.equal(sendInquiry.mock.calls.length, 0);
  const invalid = [...container.querySelectorAll('[aria-invalid="true"]')].map(e => e.getAttribute('data-field'));
  assert.deepEqual(invalid, ['origin', 'destination', 'cargo', 'volume', 'contact.company', 'contact.email', 'consent.contact']);
  assert.equal(document.activeElement.name, 'origin');
  assert.equal($('#' + CSS.escape($('[name="origin"]').getAttribute('aria-describedby'))).textContent, 'Enter the pickup location.');
  // Corrected, a field loses its error at once.
  await act(() => type('origin', 'Binh Duong'));
  assert.equal($('[name="origin"]').getAttribute('aria-invalid'), null);
});

test('sent: the request carries the service, its source and the page; "sent" and the reference only after a 201', async () => {
  sendInquiry.mockResolvedValueOnce({ status: 201, body: { reference: 'HMV-2026-7KQ4XM' } });
  await render('en');
  await fill();
  await submit();
  const [request, options] = sendInquiry.mock.calls[0];
  assert.deepEqual(options, { url: ENDPOINT });
  assert.equal(ENDPOINT, '/api/route-assessment');
  assert.deepEqual([request.service, request.source, request.locale, request.context.page], ['vietnam-cambodia-consolidation', 'en_route_assessment', 'en', location.pathname]);
  assert.deepEqual(request.contact, { company: 'Factory Co', email: 'ops@factory.example', name: '', phone: '' });
  assert.deepEqual(request.consent, { contact: true, version: CONSENT_VERSION });
  assert.match(request.idempotencyKey, /^[A-Za-z0-9-]{8,64}$/);
  assert.ok($('output').textContent.includes('HMV-2026-7KQ4XM'));
  assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', product: 'vietnam-cambodia-consolidation', locale: 'en', route: 'route_assessment' }]);
  // Another request starts empty.
  await act(() => $('output button').click());
  assert.equal($('[name="origin"]').value, '');
});

test('failed: the answers kept, a retry with the same key, the email draft; a 409 takes a new key', async () => {
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await render('vi');
  await fill();
  await act(() => type('phone', '+84 90 123 4567'));
  await submit();
  const alert = $('[role="alert"]');
  assert.ok(alert.textContent.includes(vnCambodiaConsolidation.vi.form.failed.text));
  assert.equal($('[name="origin"]').value, 'Binh Duong');
  await act(() => alert.querySelector('button[type="submit"]').click());
  const keys = () => sendInquiry.mock.calls.map(([r]) => r.idempotencyKey);
  assert.equal(keys()[1], keys()[0]);
  sendInquiry.mockResolvedValueOnce({ status: 409, body: { error: 'conflict' } });
  await submit();
  await submit();
  assert.notEqual(keys()[3], keys()[2]);
  const assign = vi.fn();
  vi.stubGlobal('location', { ...location, assign, pathname: location.pathname });
  await act(() => [...$('[role="alert"]').querySelectorAll('button')].at(-1).click());
  vi.unstubAllGlobals();
  assert.deepEqual(assign.mock.calls, [['#email-draft']]);
  assert.deepEqual(createInquiryMailto.mock.calls.at(-1)[0], {
    company: 'Factory Co', name: '', email: 'ops@factory.example', product: 'Vietnam–Cambodia Consolidation', destination: 'Phnom Penh', volume: '2 CBM',
    requirements: [['Origin', 'Binh Duong'], ['Cargo', 'Cartons of parts'], ['Expected frequency', ''], ['Phone', '+84 90 123 4567'], ['Preferred contact', '']], message: '',
  });
});

test('without a commercial mailbox configured: the failure keeps the answers and offers the retry only', async () => {
  hasEmailDraft.mockReturnValue(false);
  sendInquiry.mockResolvedValue({ status: 503, body: { error: 'unavailable' } });
  await render('en');
  await fill();
  await submit();
  const alert = $('[role="alert"]');
  assert.deepEqual([...alert.querySelectorAll('button')].map(b => b.textContent), [vnCambodiaConsolidation.en.form.failed.retry]);
  assert.equal($('[name="origin"]').value, 'Binh Duong');
  hasEmailDraft.mockReturnValue(true);
});

test("the server's field errors are shown at their fields, the first focused once the form is enabled again", async () => {
  sendInquiry.mockResolvedValueOnce({ status: 400, body: { error: 'invalid', fields: ['contact.email'] } });
  await render('en');
  await fill();
  await submit();
  assert.equal($('[name="email"]').getAttribute('aria-invalid'), 'true');
  assert.equal(document.activeElement, $('[name="email"]'));
  assert.equal($('[role="alert"]'), null);
});
