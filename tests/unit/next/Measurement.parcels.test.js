// @vitest-environment jsdom
import { test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { registrationResponse } from '@/next/parcels/service';
import { $, button, kept, open, pick, press, radio, site, state, step, text, until, write, writeAll } from '../../support/parcelPage.js';

// The measurement HMV may switch on one day, and the page of parcels both ways, as they are and on one page: neither may take from the other what it
// needs. The providers' own scripts are not loaded; what they would read is the address, so every address the page has had since they were asked for is
// noted. In a real browser: docs/inbound/PARCEL_JOURNEY.md, "What is counted".
const LINK = 'way=in&to=jp&as=family&from=home_family&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa';
const said = name => new URL(location.href).searchParams.get(name);

/** The page with the measurement, before or after it in the document, of a visitor who has agreed. Returns every address since a provider's script was asked for. */
async function measured(query, { isFirst = false, ...over } = {}) {
  localStorage.setItem('hmv_measurement', 'yes');
  for (const name of ['gaLayer', 'fbq', '_fbq']) delete window[name];
  document.head.replaceChildren();
  const seen = [];
  const note = () => { if (document.head.querySelector('script')) seen.push(location.href); };
  for (const how of ['pushState', 'replaceState']) {
    const change = History.prototype[how];
    vi.spyOn(history, how).mockImplementation((...args) => { change.apply(history, args); note(); });
  }
  // What the browser keeps of how the document was opened, which no later address changes.
  performance.getEntriesByType = () => [{ name: `https://example.test/?${query}${over.hash ?? ''}` }];
  const append = Element.prototype.append;
  vi.spyOn(document.head, 'append').mockImplementation((...nodes) => { append.apply(document.head, nodes); note(); });
  await open(query, {
    ...over,
    around: async journey => {
      const [{ Measurement }, { AnchorHistory }] = [await import('@/next/Measurement.tsx'), await import('@/next/AnchorHistory.tsx')];
      const measurement = h(Measurement, { key: 'measurement', lang: 'vi', ga: 'G-ABC1234567', pixel: '123456789012345' });
      return [h(AnchorHistory, { key: 'anchors' }), ...(isFirst ? [measurement, journey] : [journey, measurement])];
    },
  });
  return seen;
}
const google = name => window.gaLayer.map(args => [...args]).filter(([, event]) => event === name);
const given = () => JSON.stringify([window.gaLayer.map(args => [...args]), window.fbq.queue]);

test.each([true, false])('a link from a post, to the registration and its own link: the direction, the country, who they are and the campaign stay, nobody’s code, key or name is readable (measurement first: %s)', async isFirst => {
  let seen = await measured(LINK, { isFirst });
  assert.equal(document.head.querySelectorAll('script').length, 2);
  assert.deepEqual(['way', 'to', 'as', 'from', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].map(said), ['in', 'jp', 'family', 'home_family', 'facebook', 'social', 'tet_2027', 'nguoi_than_o_xa']);
  assert.ok(radio('Gửi về Việt Nam').checked ?? radio('Gửi về Việt Nam').getAttribute('aria-checked') === 'true');

  await pick('parcel-vn', 'da nang');
  await pick('parcel-region', 'tokyo');
  await writeAll({ 'parcel-i0-kind': 'clothes', 'parcel-i0-name': 'Áo khoác', 'parcel-kg': '5' });
  await press($('#parcel-unsized'));
  await press(radio('Quà tặng'));
  await press(button('Kiểm tra điều kiện'));
  await until(() => $('#why-title'));
  assert.equal(location.hash, '#service');
  await press(button('Nhờ HMV kiểm tra tuyến'));
  // Who they are came with the link: the one in Vietnam, for whom the family sends.
  assert.equal(radio('Tôi nhận').getAttribute('aria-checked'), 'true');
  await writeAll({ 'order-name': 'Nguoi Thu Mot', 'order-phone': '+84 900000001' });
  await press($('#order-agree'));
  // What a review copy records is a test, which is never counted: here the same answer is given to a customer.
  site.failing = async ({ url, method, body }) => {
    if (method !== 'POST') return null;
    const answer = await registrationResponse(new Request(`https://example.test${url}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
    return Response.json({ ...await answer.json(), test: false }, { status: answer.status });
  };
  await press(button('Gửi yêu cầu kiểm tra tuyến'));
  await until(() => $('[data-code]'));

  const [record] = kept();
  const secrets = [record.reference, record.viewKey, 'Nguoi', '900000001', 'khoác', 'HMV-P-'];
  const isClean = what => secrets.every(secret => !decodeURIComponent(what).includes(secret));
  assert.deepEqual([record.parcel.way, record.parcel.country, record.people.registrant.role, record.campaign, record.source.cta], ['in', 'JP', 'recipient', 'TET_2027', 'home_event_family']);
  assert.deepEqual(record.source.utm, { source: 'facebook', medium: 'social', campaign: 'tet_2027', content: 'nguoi_than_o_xa' });
  assert.equal(location.hash, '#done-1');
  assert.ok(seen.length > 3 && seen.every(isClean), seen.join('\n'));
  assert.ok(seen.every(address => ['way=in', 'to=jp', 'as=family', 'utm_campaign=tet_2027'].every(word => address.includes(word))), seen.join('\n'));
  assert.ok(isClean(given()), given());
  assert.deepEqual(google('generate_lead').map(([, , params]) => [params.way, params.country, params.product]), [['in', 'jp', 'parcel-registration']]);
  const link = $('section[aria-labelledby=link-title] input').value;
  assert.ok(link.endsWith(`#${record.reference}.${record.viewKey}`));

  // Loaded again: the same registration. Then its link, in a tab that knows nothing: shown, out of the address, and no provider is started in
  // that document, because the browser's own record of the visit still has the link.
  const own = new URL(location.href);
  seen = await measured(own.searchParams.toString().replace(/^at=[^&]*&/, ''), { isFirst, hash: own.hash });
  await until(() => $('[data-code]'));
  assert.ok(seen.length && seen.every(isClean), seen.join('\n'));
  // Its link put into the address of this page, which is measured: shown, and out of the address before anybody hears of it.
  const heard = [];
  const note = event => heard.push(location.href, event.newURL ?? '');
  for (const event of ['popstate', 'hashchange']) window.addEventListener(event, note);
  await press(button('Đăng ký thêm kiện'));
  assert.equal(location.hash, '');
  await act(() => { location.hash = new URL(link).hash; });
  await until(() => $('[data-code]'));
  assert.deepEqual([text('[data-code]'), location.hash], [record.reference, '#done-1']);
  // A code alone opens nothing, and does not stay either.
  await act(() => { location.hash = `#${record.reference}`; });
  await until(() => step() === 'Thông tin kiện hàng');
  assert.equal(location.hash, '');
  for (const event of ['popstate', 'hashchange']) window.removeEventListener(event, note);
  assert.ok(heard.length >= 4 && heard.every(isClean), heard.join('\n'));
  assert.ok(seen.every(isClean), seen.join('\n'));
  sessionStorage.clear();
  seen = await measured('way=in&to=jp', { isFirst, hash: new URL(link).hash });
  await until(() => $('[data-code]'));
  assert.deepEqual([text('[data-code]'), state(), location.hash], [record.reference, 'AWAITING_ROUTE_CHECK', '#done-1']);
  const isStarted = () => seen.length > 0 || document.head.querySelector('script') !== null || window.gaLayer !== undefined || window.fbq !== undefined;
  assert.equal(isStarted(), false);
  await press(button('Đăng ký thêm kiện'));
  assert.deepEqual([step(), said('way'), said('to')], ['Thông tin kiện hàng', 'in', 'jp']);
  await write('parcel-i0-name', 'Khăn');
  assert.equal(isStarted(), false);
});

test('what no list of the site knows leaves the address, and the journey stands; an address of somebody’s record is not read at all', async () => {
  await measured('way=in&to=jp&as=family&from=home_family&name=Nguyen+Van+Test&phone=0912345678&utm_source=zalo&utm_campaign=0912345678');
  assert.equal(location.search, '?way=in&to=jp&as=family&from=home_family&utm_source=zalo&utm_campaign=unlisted');
  assert.doesNotMatch(given(), /Nguyen|0912345678/);
  // A word that is no direction: what this tab said last, and in a new one the page's own, from Vietnam.
  await measured('way=back&to=jp');
  assert.deepEqual([said('way'), said('to')], ['in', 'jp']);
  sessionStorage.clear();
  await measured('way=back&to=jp');
  assert.deepEqual([said('way'), said('to')], ['out', 'jp']);
  // A code without its key is nobody's link: the page leaves it where it is, and no provider is started.
  const seen = await measured('way=in&to=jp', { hash: '#HMV-P-2027-ABC234' });
  assert.deepEqual([seen, document.head.querySelectorAll('script').length, window.gaLayer], [[], 0, undefined]);
});
