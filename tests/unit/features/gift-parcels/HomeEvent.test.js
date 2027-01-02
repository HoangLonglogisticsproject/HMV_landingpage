// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { publish } from '../../../support/publish.js';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { FEATURED, destinationName } from '@/data/logistics/destinations.js';
import { giftEvent } from '@/data/logistics/giftCampaign.js';
import { LANES, SEASON } from '@/data/logistics/giftSeason.js';
import { INBOUND } from '@/data/logistics/parcelLanes.js';
import { HomeEvent } from '@/features/gift-parcels/HomeEvent.jsx';
import { leftUntil } from '@/features/gift-parcels/countdown.js';
import { bothWays, instant, seasonAt } from '@/features/gift-parcels/season.js';

// The season's event on the homepage: what it says and to whom, whose clock it follows, and that it goes when the season does.
const lanesNow = vi.hoisted(() => vi.fn());
const inboundNow = vi.hoisted(() => vi.fn());
vi.mock('@/next/inquiry/laneBoard', () => ({ giftLanes: lanesNow, inboundLanes: inboundNow }));
// Next.js keeps the answer for five minutes; here it is asked each time.
vi.mock('next/cache', () => ({ unstable_cache: ask => ask }));

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
const T = time => Date.parse(`${time}+07:00`);
const TET = instant(SEASON.endsAt);
const DAY = 86_400_000;
const OPEN = { listed: true, status: 'open', cutoff: '2027-01-20T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const event = (lang, now, lanes = LANES, over = {}) => h(TestRouter, { path: lang === 'vi' ? '/vi' : '/' },
  h(HomeEvent, { lang, c: giftEvent(lang), ends: TET, state: seasonAt(now, { lanes }), photo: null, ...over }));

let container, root;
const strip = () => container.querySelector('[data-home-event]');
const figures = () => [...container.querySelectorAll('[data-figure]')].map(span => span.textContent);
/** What GET /api/gift-lanes says, by the server's clock: `ahead` of this device's. */
const server = (lanes, ahead = 0) => vi.fn(async () => Response.json({ now: Date.now() + ahead, ...seasonAt(Date.now() + ahead, { lanes }) }));
/** The same where the page of parcels both ways is open. */
const bothAt = (now, lanes, back) => {
  const { out, in: inbound } = bothWays(now, lanes, back);
  return { ...out, inbound };
};
const serverBoth = (lanes, back) => vi.fn(async () => Response.json({ now: Date.now(), ...bothAt(Date.now(), lanes, back) }));
const mount = async element => {
  await act(() => root.render(element));
  await act(() => vi.advanceTimersByTimeAsync(10));
};

beforeEach(() => {
  vi.useFakeTimers();
  container = document.body.appendChild(document.createElement('div'));
  root = createRoot(container);
});
afterEach(async () => {
  sessionStorage.clear();
  await act(() => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test('the time left: whole days, then the clock; nothing below zero', () => {
  assert.deepEqual(leftUntil(TET, T('2026-12-30T09:41:07')), ['37', '14', '18', '53']);
  assert.deepEqual(leftUntil(TET, TET - DAY), ['1', '00', '00', '00']);
  assert.deepEqual(leftUntil(TET, TET - 1000), ['0', '00', '00', '01']);
  for (const now of [TET, TET + DAY]) assert.deepEqual(leftUntil(TET, now), ['0', '00', '00', '00']);
});

test('the campaign for a first-time visitor, in both languages: the headline, whose clock, a way in for either side of the family and for a business, the parcel already sent', () => {
  const now = T('2027-01-04T09:00:00');
  for (const [lang, words] of [
    ['vi', ['Gửi Tết Việt,', 'gần nhau hơn.', 'Tết Đinh Mùi 2027', 'đến mùng Một Tết', 'Giờ Việt Nam. Hạn giao kiện tùy từng tuyến.', '/vi/gui-qua-tu-viet-nam?from=home#request', '/vi/gui-qua-tu-viet-nam?from=home_destination&amp;to=us#request', '/vi/gui-qua-tu-viet-nam?from=home_family&amp;as=family#request', '/vi/tinh-trang-kien-hang', 'Nhận báo giá vận chuyển']],
    ['en', ['A gift of Tết,', 'a little closer.', 'Tết 2027', 'until Tết', 'Vietnam time. The last handover depends on the route.', '/send-gifts-from-vietnam?from=home#request', '/send-gifts-from-vietnam?from=home_destination&amp;to=us#request', '/send-gifts-from-vietnam?from=home_family&amp;as=family#request', '/parcel-status', 'Get a freight quotation']],
  ]) {
    const html = renderToStaticMarkup(event(lang, now));
    for (const word of words) assert.ok(html.includes(word), `${lang}: ${word}\n${html}`);
    // Never a promise, a price, a place left, a tracking result or a heading among the page's own.
    assert.doesNotMatch(html, /kịp Tết|in time for|giá (từ|chỉ)|price (from|only)|còn chỗ|spots|tra cứu|<h\d/i, lang);
    // Once a lane is confirmed, its own last handover, which is not what the clock counts to.
    const confirmed = renderToStaticMarkup(event(lang, now, { ...LANES, US: OPEN }));
    assert.match(confirmed, lang === 'vi' ? /Giờ Việt Nam\. Hạn giao kiện: Mỹ 17:00 20\/1/ : /Vietnam time\. Last handover: United States 20 Jan, 17:00</);
  }
});

test('both ways, once the page of parcels is open: every way in has the direction, the country and who they are, and they are there on coming back', async () => {
  const now = T('2027-01-04T09:00:00');
  vi.setSystemTime(now);
  const lanes = { ...LANES, AU: { ...OPEN, status: 'closed' } };
  const both = lang => event(lang, now, lanes, { parcels: true, state: bothAt(now, lanes, INBOUND) });
  vi.stubGlobal('fetch', serverBoth(lanes, INBOUND));
  window.dataLayer = [];
  await mount(both('vi'));
  const press = el => act(() => el.click());
  const suggest = name => press([...container.querySelectorAll('button')].find(button => button.textContent === name));
  /** Where the campaign's button, the finder's and the family's link lead. */
  const ways = () => ['home', 'home_destination', 'home_family'].map(from => [...container.querySelectorAll('a')].find(a => new URL(a.href).searchParams.get('from') === from).getAttribute('href'));
  const PAGE = '/vi/gui-hang-quoc-te';
  assert.match(strip().textContent, /Gửi quà và hàng cá nhân hai chiều giữa Việt Nam và Mỹ, Anh, Canada, Hàn Quốc cùng nhiều quốc gia khác\./);
  assert.deepEqual(ways(), [`${PAGE}?from=home&way=out`, `${PAGE}?from=home_destination&way=out&to=us`, `${PAGE}?from=home_family&way=out&as=family`]);

  // Somebody in Japan sends to Vietnam.
  await press(container.querySelector('input[value=in]'));
  await suggest('Nhật Bản');
  assert.deepEqual(ways(), [`${PAGE}?from=home&way=in&to=jp`, `${PAGE}?from=home_destination&way=in&to=jp`, `${PAGE}?from=home_family&way=in&to=jp&as=family`]);
  const card = container.querySelector('#home-destinations');
  // Nobody has confirmed a lane to Vietnam: HMV looks into it first, and says nothing of a schedule that may never be.
  assert.match(card.textContent, /Kiện gửi từ nước nào\?.*HMV kiểm tra khả năng vận chuyển của tuyến này rồi liên hệ với bạn\..*Bạn ở Việt Nam\? Nhờ người thân gửi về/);
  assert.doesNotMatch(card.textContent, /Lịch và hạn giao kiện|đang nhận tư vấn/);
  assert.match(strip().textContent, /Hạn giao kiện tùy từng tuyến/);
  assert.doesNotMatch(strip().innerHTML, /gui-qua-tu-viet-nam|kịp Tết/);
  await press(strip().querySelector('a'));
  assert.deepEqual(window.dataLayer.at(-1), { event: 'campaign_click', campaign: 'tet_2027', source: 'hero', destination: 'jp', way: 'in', locale: 'vi' });
  delete window.dataLayer;

  // Back from the other page, and in the other language.
  await mount(null);
  await mount(both('vi'));
  assert.deepEqual(ways()[0], `${PAGE}?from=home&way=in&to=jp`);
  await mount(null);
  await mount(both('en'));
  assert.deepEqual(ways(), ['home', 'home_destination', 'home_family'].map((from, i) => `/international-parcels?from=${from}&way=in&to=jp${i === 2 ? '&as=family' : ''}`));

  // A lane stopped on the way out is stopped there alone.
  await suggest('Australia');
  assert.match(card.ownerDocument.querySelector('#home-destinations a').textContent, /Describe the parcel/);
  await press(container.querySelector('input[value=out]'));
  assert.match(container.querySelector('#home-destinations').textContent, /not taking requests/i);
});

test('each direction by its own schedule: the last handover of the way chosen, and after it, that one alone speaks of after Tết', async () => {
  const now = T('2027-01-21T09:00:00');
  vi.setSystemTime(now);
  const late = { ...OPEN, cutoff: '2027-01-25T17:00:00+07:00' };
  // From Vietnam the last handover is past; from Japan it is four days off, signed by operations.
  const [lanes, back] = [Object.fromEntries(Object.keys(LANES).map(id => [id, OPEN])), { ...Object.fromEntries(Object.keys(INBOUND).map(id => [id, { ...OPEN, status: 'full' }])), JP: late }];
  vi.stubGlobal('fetch', serverBoth(lanes, back));
  await mount(event('vi', now, lanes, { parcels: true, state: bothAt(now, lanes, back) }));
  assert.equal(strip().dataset.phase, 'after');
  await act(() => container.querySelector('input[value=in]').click());
  assert.equal(strip().dataset.phase, 'season');
  assert.match(strip().textContent, /Hạn giao kiện: Nhật Bản 17:00 25\/1/);
  // An answer of a server that knows one direction alone changes nothing here.
  vi.stubGlobal('fetch', server({ ...lanes, US: { ...OPEN, eventOff: true } }));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.equal(strip().hidden, false);
  // Operations end the campaign: for both directions.
  vi.stubGlobal('fetch', serverBoth({ ...lanes, US: { ...OPEN, eventOff: true } }, back));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.equal(strip().hidden, true);
});

test('the page the server keeps is the same however often it is made, until what HMV says of a lane changes', () => {
  const at = (time, lanes) => {
    vi.setSystemTime(T(time));
    return renderToString(event('vi', T(time), lanes));
  };
  const made = at('2027-01-04T09:00:00');
  assert.match(made, /data-figure="true">–</);
  assert.equal(at('2027-01-05T21:31:07'), made);
  assert.notEqual(at('2027-01-05T21:31:07', { ...LANES, US: OPEN }), made);
});

test('the figures are set before they are painted, by the visitor’s clock, on a page made hours ago; over by then, nothing is shown', () => {
  const made = T('2027-01-04T09:00:00');
  for (const [device, shown] of [[made + 5 * 3_600_000, true], [T('2027-01-23T00:00:00'), true], [TET, false]]) {
    vi.setSystemTime(device);
    container.innerHTML = renderToStaticMarkup(event('vi', made));
    // As the browser runs it: its text, with nothing from this module.
    new Function(container.querySelector('script').textContent)();
    assert.equal(!strip().hidden, shown, new Date(device).toISOString());
    if (shown) assert.deepEqual(figures(), leftUntil(TET, device));
  }
  container.innerHTML = '';
});

test('the homepage’s hero follows the campaign, and comes before the script, for which a browser stops reading the page', () => {
  const html = renderToStaticMarkup(event('vi', T('2027-01-04T09:00:00'), LANES, { children: h('section', null, 'HERO') }));
  assert.match(html, /<\/div><section>HERO<\/section><script/);
});

test('the page React takes over is the one the server sent, however old it is: no error, and the figures go on by the second', async () => {
  const made = T('2027-01-04T09:00:00');
  vi.setSystemTime(made);
  const element = event('vi', made);
  await act(() => root.unmount());
  container.innerHTML = renderToString(element);
  const errors = vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.setSystemTime(made + 3_600_000);
  vi.stubGlobal('fetch', server(LANES));
  root = await act(() => hydrateRoot(container, element, { onRecoverableError: error => errors(error) }));
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  assert.deepEqual(errors.mock.calls, []);
  assert.deepEqual(figures(), leftUntil(TET, made + 3_602_000));
  errors.mockRestore();
});

test('a tab left open: after the last handover it stays and no longer speaks of a parcel before Tết; at Tết it goes by itself', async () => {
  const cutoff = T('2027-01-20T17:00:00');
  vi.stubGlobal('fetch', server({ US: OPEN }));
  vi.setSystemTime(cutoff - 2_000);
  await mount(event('vi', cutoff - 2_000, { US: OPEN }));
  assert.match(strip().textContent, /Gửi Tết Việt.*Gửi quà Tết.*Hạn giao kiện: Mỹ/);
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  assert.equal(strip().hidden, false);
  assert.match(strip().textContent, /Gửi quà Việt.*Gửi quà quốc tế.*Kiện gửi từ nay có thể đến sau Tết/);
  assert.doesNotMatch(strip().textContent, /Gửi quà Tết|Gửi Tết Việt|Hạn giao kiện/);
  vi.setSystemTime(TET - 2_000);
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  assert.equal(strip().hidden, true);

  // Sixteen days before Tết, by operations' word alone: seen on coming back to the tab.
  const now = T('2027-01-10T09:00:00');
  vi.setSystemTime(now);
  await mount(null);
  await mount(event('vi', now, { US: OPEN }));
  assert.equal(strip().hidden, false);
  vi.stubGlobal('fetch', server({ US: { ...OPEN, status: 'full' } }));
  const back = () => act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(10); });
  await back();
  assert.match(strip().textContent, /Kiện gửi từ nay có thể đến sau Tết/);
  // The lane stopped: the campaign stays for every other country, and says so of this one.
  vi.stubGlobal('fetch', server({ US: { ...OPEN, status: 'closed' } }));
  await back();
  assert.equal(strip().hidden, false);
  assert.match(strip().textContent, /tạm ngưng nhận yêu cầu cho điểm đến này/);
  vi.stubGlobal('fetch', server({ US: { ...OPEN, status: 'closed', othersOff: true } }));
  await back();
  assert.equal(strip().hidden, true);
});

test('two cut-offs in one open tab: each last handover leaves at its own moment, by the clock alone', async () => {
  const lanes = { US: { ...OPEN, cutoff: '2027-01-18T17:00:00+07:00' }, CA: OPEN };
  const first = T('2027-01-18T17:00:00');
  // The line is down all along: no answer is needed for a time already known.
  const ask = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
  vi.stubGlobal('fetch', ask);
  for (const [lang, both, first1, other] of [['vi', 'Mỹ 17:00 18/1 · Canada 17:00 20/1', /Mỹ 17:00 18\/1/, /Canada 17:00 20\/1/], ['en', 'United States 18 Jan, 17:00 · Canada 20 Jan, 17:00', /United States 18 Jan, 17:00/, /Canada 20 Jan, 17:00/]]) {
    vi.setSystemTime(first - 2_000);
    await mount(null);
    await mount(event(lang, first - 2_000, lanes));
    assert.ok(strip().textContent.includes(both), strip().textContent);
    assert.match(strip().textContent, first1);
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    assert.doesNotMatch(strip().textContent, first1);
    assert.match(strip().textContent, other);
    assert.equal(strip().hidden, false);
  }
  vi.setSystemTime(T('2027-01-20T16:59:59'));
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  assert.match(strip().textContent, /may arrive after Tết/);
  // The other lane still waits for its schedule, or is full.
  for (const [status, said] of [['pending', /Hạn giao kiện tùy từng tuyến/], ['full', /có thể đến sau Tết/]]) {
    vi.setSystemTime(first - 1_000);
    await mount(null);
    await mount(event('vi', first - 1_000, { ...lanes, CA: { ...OPEN, status } }));
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    assert.match(strip().textContent, said, status);
  }
});

test('HMV ends the event, or stops a lane, before its time: an open tab that nobody touches follows within a minute, and asks no more often', async () => {
  const now = T('2027-01-10T09:00:00');
  vi.setSystemTime(now);
  const lanes = { US: OPEN, CA: OPEN };
  vi.stubGlobal('fetch', server(lanes));
  await mount(event('vi', now, lanes));
  const said = server({ ...lanes, US: { ...OPEN, status: 'closed' } });
  vi.stubGlobal('fetch', said);
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.match(strip().textContent, /tạm ngưng nhận yêu cầu cho điểm đến này.*/);
  assert.doesNotMatch(strip().textContent, /Hạn giao kiện: Mỹ/);
  assert.equal(said.mock.calls.length, 1);
  vi.stubGlobal('fetch', server({ US: { ...OPEN, eventOff: true }, CA: OPEN }));
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.equal(strip().hidden, true);
});

test('the same moment for everyone: a device days off follows the server; in another time zone the figures are the same', async () => {
  const now = T('2027-01-10T09:00:00');
  vi.setSystemTime(now + 3 * DAY);
  vi.stubGlobal('fetch', server(LANES, -3 * DAY));
  await mount(event('vi', now));
  assert.deepEqual(figures(), leftUntil(TET, Date.now() - 3 * DAY));
  // Without an answer the visitor's own clock counts, and the strip stays as it was made.
  vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
  vi.setSystemTime(now);
  await mount(null);
  await mount(event('vi', now));
  assert.deepEqual([strip().hidden, figures()], [false, leftUntil(TET, Date.now())]);
});

/** The homepage's own part of it (src/next/homeEvent.tsx): whether there is an event at all. */
const { SeasonEvent } = await import('@/next/homeEvent.tsx');
test('where the page of parcels both ways is open, a stopped direction does not end the campaign of the other', async () => {
  vi.setSystemTime(T('2027-01-10T09:00:00'));
  const stopped = Object.fromEntries(Object.entries(LANES).map(([id, lane]) => [id, { ...lane, status: 'closed', othersOff: true }]));
  const shows = async () => {
    const made = await SeasonEvent({ lang: 'vi', children: () => 'HERO' });
    return made === 'HERO' ? null : made.props;
  };
  // A local build or a review copy: both pages are open.
  vi.stubEnv('SITE_INDEXABLE', '');
  lanesNow.mockReset().mockResolvedValue(stopped);
  inboundNow.mockReset().mockResolvedValue(INBOUND);
  const both = await shows();
  assert.deepEqual([both.parcels, both.state.event, both.state.inbound.event.includes('JP')], [true, [], true]);
  // Ended by hand, in the gift lanes' tab: both.
  lanesNow.mockResolvedValue({ ...LANES, US: { ...LANES.US, eventOff: true } });
  assert.equal(await shows(), null);
});
test('the homepage has the event until Tết, only while its page is published and HMV takes a request for any country', async () => {
  const at = async (time, lanes = LANES) => {
    vi.setSystemTime(T(time));
    lanesNow.mockReset().mockResolvedValue(lanes);
    return await SeasonEvent({ lang: 'vi', children: below => (below ? 'BELOW' : 'HERO') }) !== 'HERO';
  };
  // A clean public build, before the gift page is published.
  vi.stubEnv('SITE_INDEXABLE', 'true');
  publish();
  assert.deepEqual([await at('2027-01-04T09:00:00'), lanesNow.mock.calls.length], [false, 0]);
  publish('/send-gifts-from-vietnam');
  assert.equal(await at('2027-01-04T09:00:00'), true);
  assert.deepEqual([await at('2027-01-23T00:00:00'), await at('2027-02-05T23:59:59')], [true, true]);
  // From Tết on nobody is asked about lanes any more.
  assert.deepEqual([await at('2027-02-06T00:00:00'), lanesNow.mock.calls.length], [false, 0]);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'full' }, CA: { ...OPEN, status: 'closed' } }), true);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'closed' }, CA: { ...OPEN, status: 'closed' } }), true);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'closed', othersOff: true }, CA: { ...OPEN, status: 'closed' } }), false);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'full' }, CA: OPEN }), true);
  // The lanes tab cannot be read: nobody is invited on an old word.
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...LANES.US, unread: true }, CA: { ...LANES.CA, unread: true } }), false);
});

test('the destination: chosen from the suggestions or by typing in either language, with what HMV does there, and carried to the form', async () => {
  const now = T('2027-01-04T09:00:00');
  vi.setSystemTime(now);
  vi.stubGlobal('fetch', server(LANES));
  window.dataLayer = [];
  await mount(event('vi', now));
  const go = () => container.querySelector('a[href*="home_destination"]');
  const input = container.querySelector('[role=combobox]');
  const press = key => act(() => input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })));
  assert.match(go().textContent, /Tư vấn & báo giá/);
  await act(() => [...container.querySelectorAll('button')].find(b => b.textContent === 'Nhật Bản').click());
  assert.match(go().getAttribute('href'), /from=home_destination&to=jp#request$/);
  assert.match(go().textContent, /Tư vấn & báo giá/);
  // By typing, without accents; Escape brings the last choice back.
  const type = text => act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await type('ha lan');
  assert.equal(input.getAttribute('aria-expanded'), 'true');
  await press('Escape');
  assert.equal(input.value, 'Nhật Bản');
  await type('ha lan');
  await press('Enter');
  assert.equal(input.value, 'Hà Lan');
  assert.match(go().getAttribute('href'), /to=nl#/);
  assert.match(go().textContent, /Kiểm tra tuyến/);
  assert.match(strip().textContent, /HMV kiểm tra khả năng vận chuyển của tuyến này/);
  // Nothing by that name: only "somewhere else" is left.
  await type('xyzxyz');
  assert.deepEqual([...container.querySelectorAll('[role=option]')].map(li => li.textContent), ['Nơi khác']);
  await press('Enter');
  assert.match(go().getAttribute('href'), /to=other#/);
  const heard = window.dataLayer.filter(e => e.event === 'destination_select').map(e => e.destination);
  assert.deepEqual(heard, ['jp', 'nl', 'other']);
  assert.ok(!JSON.stringify(window.dataLayer).includes('xyz'));
  delete window.dataLayer;
});

test('what the homepage hands to the browser is data: Next.js cannot pass a function on', () => {
  for (const lang of ['vi', 'en']) assert.deepEqual(structuredClone(giftEvent(lang)), giftEvent(lang));
});

test('their own choice goes with every way to the form, and is there again when they come back; the suggested country is reported as nobody’s choice', async () => {
  vi.setSystemTime(T('2027-01-04T09:00:00'));
  vi.stubGlobal('fetch', server(LANES));
  window.dataLayer = [];
  await mount(event('vi', Date.now()));
  const link = from => container.querySelector(`a[href*="from=${from}"]`);
  const query = from => link(from).getAttribute('href').split('?')[1];
  const clicked = async from => { await act(() => link(from).click()); return window.dataLayer.at(-1); };
  // Nobody chose the United States yet: the family's form asks.
  assert.deepEqual(['home_destination', 'home_family'].map(query), ['from=home_destination&to=us#request', 'from=home_family&as=family#request']);
  assert.equal((await clicked('home_destination')).destination, undefined);
  for (const id of FEATURED) {
    const to = id.toLowerCase();
    await act(() => [...container.querySelectorAll('button')].find(b => b.textContent === destinationName(id, 'vi')).click());
    assert.deepEqual(['home_destination', 'home_family'].map(query), [`from=home_destination&to=${to}#request`, `from=home_family&to=${to}&as=family#request`]);
    assert.equal(link('home&').getAttribute('href').split('?')[1], `from=home&to=${to}#request`);
    assert.deepEqual(await clicked('home_family'), { event: 'campaign_click', campaign: 'tet_2027', source: 'family', destination: to, locale: 'vi' });
  }
  // The suggested one too, once they press it themselves; the same one twice is one choice.
  const selected = window.dataLayer.filter(e => e.event === 'destination_select').map(e => e.destination);
  assert.deepEqual(selected, FEATURED.map(id => id.toLowerCase()));
  delete window.dataLayer;
  await act(() => root.unmount());
  root = createRoot(container);
  await mount(event('en', Date.now()));
  assert.equal(container.querySelector('[role=combobox]').value, 'France');
});

test('the first lines name countries HMV takes requests for, never a stopped one', async () => {
  const text = lanes => renderToStaticMarkup(event('vi', T('2027-01-04T09:00:00'), lanes));
  assert.match(text(LANES), /đến Mỹ, Anh, Úc, Canada và nhiều nước khác/);
  assert.match(text({ ...LANES, US: { ...LANES.US, status: 'closed' } }), /đến Anh, Úc, Canada, Hàn Quốc và nhiều nước khác/);
});

test('campaign_view: once, when half of it is on the screen, not when the page is made', async () => {
  const seen = [];
  vi.stubGlobal('IntersectionObserver', class { constructor(on) { this.on = on; seen.push(this); } observe() {} disconnect() { this.gone = true; } });
  vi.stubGlobal('fetch', server(LANES));
  vi.setSystemTime(T('2027-01-04T09:00:00'));
  window.dataLayer = [];
  await mount(event('vi', Date.now()));
  const views = () => window.dataLayer.filter(e => e.event === 'campaign_view');
  const show = ratio => seen[0].on([{ intersectionRatio: ratio, intersectionRect: { height: 10 } }]);
  show(0.2);
  assert.equal(views().length, 0);
  show(0.6);
  assert.deepEqual([views(), seen[0].gone], [[{ event: 'campaign_view', campaign: 'tet_2027', locale: 'vi' }], true]);
  await act(() => container.querySelector('a[href$="from=home#request"]').click());
  assert.deepEqual(window.dataLayer.at(-1), { event: 'campaign_click', campaign: 'tet_2027', source: 'hero', locale: 'vi' });
  delete window.dataLayer;
});
