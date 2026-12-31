// @vitest-environment jsdom
import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { act, createElement as h } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { publish } from '../../../support/publish.js';
import { TestRouter } from '../../../support/TestRouter.jsx';
import { giftEvent } from '@/data/logistics/giftParcels.js';
import { LANES, SEASON } from '@/data/logistics/giftSeason.js';
import { HomeEvent } from '@/features/gift-parcels/HomeEvent.jsx';
import { leftUntil } from '@/features/gift-parcels/countdown.js';
import { instant, seasonAt } from '@/features/gift-parcels/season.js';

// The season's event on the homepage: what it says and to whom, whose clock it follows, and that it goes when the season does.
const lanesNow = vi.hoisted(() => vi.fn());
vi.mock('@/next/inquiry/laneBoard', () => ({ giftLanes: lanesNow }));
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

test('the event for a first-time visitor, in both languages: what it is, whose clock, that handover ends earlier, one step for either side of the family', () => {
  const now = T('2027-01-04T09:00:00');
  for (const [lang, words] of [
    ['vi', ['Gửi quà Tết quốc tế', 'Tết Đinh Mùi 2027', 'Từ Việt Nam đi Mỹ và Canada', 'đến mùng Một Tết', 'Giờ Việt Nam. Hạn giao kiện sớm hơn, chờ xác nhận.', '/vi/gui-qua-tu-viet-nam?from=home&amp;as=sender#check', '/vi/gui-qua-tu-viet-nam?from=home&amp;as=family#check']],
    ['en', ['Send Tết gifts abroad', 'Lunar New Year 2027', 'From Vietnam to the US and Canada', 'until Tết, 6 Feb', 'Vietnam time. Handover closes earlier, date TBC.', '/send-gifts-from-vietnam?from=home&amp;as=sender#check', '/send-gifts-from-vietnam?from=home&amp;as=family#check']],
  ]) {
    const html = renderToStaticMarkup(event(lang, now));
    for (const word of words) assert.ok(html.includes(word), `${lang}: ${word}\n${html}`);
    // Never a promise, a price, a place left or a heading among the page's own.
    assert.doesNotMatch(html, /kịp Tết|in time for|giá|price|còn chỗ|spots|<h\d/i, lang);
    // Once a lane is confirmed, its own last handover, which is not what the clock counts to.
    const confirmed = renderToStaticMarkup(event(lang, now, { ...LANES, US: OPEN }));
    assert.match(confirmed, lang === 'vi' ? /Giờ Việt Nam\. Hạn giao kiện: Mỹ 17:00 20\/1</ : /Vietnam time\. Last handover: United States 20 Jan, 17:00</);
  }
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
  for (const [device, shown] of [[made + 5 * 3_600_000, true], [T('2027-01-23T00:00:00'), false]]) {
    vi.setSystemTime(device);
    container.innerHTML = renderToStaticMarkup(event('vi', made));
    // As the browser runs it: its text, with nothing from this module.
    new Function(container.querySelector('script').textContent)();
    assert.equal(!strip().hidden, shown, new Date(device).toISOString());
    if (shown) assert.deepEqual(figures(), leftUntil(TET, device));
  }
  container.innerHTML = '';
});

test('the homepage’s hero follows the strip, and comes before the script, for which a browser stops reading the page', () => {
  const html = renderToStaticMarkup(event('vi', T('2027-01-04T09:00:00'), LANES, { children: h('section', null, 'HERO') }));
  assert.match(html, /<\/aside><section>HERO<\/section><script/);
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

test('a tab left open: it goes by itself when the season is over, and at once when HMV ends the event or no lane is left before Tết', async () => {
  const cutoff = T('2027-01-20T17:00:00');
  vi.stubGlobal('fetch', server({ US: OPEN }));
  vi.setSystemTime(cutoff - 2_000);
  await mount(event('vi', cutoff - 2_000, { US: OPEN }));
  assert.equal(strip().hidden, false);
  await act(() => vi.advanceTimersByTimeAsync(3_000));
  assert.equal(strip().hidden, true);

  // Sixteen days before Tết, by operations' word alone: seen on coming back to the tab.
  const now = T('2027-01-10T09:00:00');
  vi.setSystemTime(now);
  await mount(null);
  await mount(event('vi', now, { US: OPEN }));
  assert.equal(strip().hidden, false);
  vi.stubGlobal('fetch', server({ US: { ...OPEN, status: 'full' } }));
  await act(async () => { document.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(10); });
  assert.equal(strip().hidden, true);
});

test('two cut-offs in one open tab: at the first only the other lane is still named, by the clock alone; at the last the event goes', async () => {
  const lanes = { US: { ...OPEN, cutoff: '2027-01-18T17:00:00+07:00' }, CA: OPEN };
  const first = T('2027-01-18T17:00:00');
  // The line is down all along: no answer is needed for a time already known.
  const ask = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
  vi.stubGlobal('fetch', ask);
  for (const [lang, both, one, other] of [['vi', 'Từ Việt Nam đi Mỹ và Canada', 'Từ Việt Nam đi Canada', /Mỹ/], ['en', 'From Vietnam to the US and Canada', 'From Vietnam to Canada', /the US|United States/]]) {
    vi.setSystemTime(first - 2_000);
    await mount(null);
    await mount(event(lang, first - 2_000, lanes));
    assert.ok(strip().textContent.includes(both), strip().textContent);
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    assert.ok(strip().textContent.includes(one), strip().textContent);
    assert.doesNotMatch(strip().textContent, other);
    assert.match(strip().textContent, lang === 'vi' ? /Canada 17:00 20\/1/ : /Canada 20 Jan, 17:00/);
    assert.equal(strip().hidden, false);
  }
  vi.setSystemTime(T('2027-01-20T16:59:59'));
  await act(() => vi.advanceTimersByTimeAsync(2_000));
  assert.equal(strip().hidden, true);
  // The other lane still waits for its schedule, or is full.
  for (const [status, hidden] of [['pending', false], ['full', true]]) {
    vi.setSystemTime(first - 1_000);
    await mount(null);
    await mount(event('vi', first - 1_000, { ...lanes, CA: { ...OPEN, status } }));
    await act(() => vi.advanceTimersByTimeAsync(2_000));
    assert.equal(strip().hidden, hidden, status);
  }
});

test('HMV ends the event, or stops a lane, before its time: an open tab that nobody touches follows within a minute, and asks no more often', async () => {
  const now = T('2027-01-10T09:00:00');
  vi.setSystemTime(now);
  const lanes = { US: OPEN, CA: OPEN };
  vi.stubGlobal('fetch', server(lanes));
  await mount(event('vi', now, lanes));
  const said = server({ ...lanes, US: { ...OPEN, status: 'full' } });
  vi.stubGlobal('fetch', said);
  await act(() => vi.advanceTimersByTimeAsync(60_000));
  assert.match(strip().textContent, /Từ Việt Nam đi Canada/);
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
test('the homepage has the event only while its page is published and a listed lane may still take a parcel for Tết', async () => {
  const at = async (time, lanes = LANES) => {
    vi.setSystemTime(T(time));
    lanesNow.mockReset().mockResolvedValue(lanes);
    return await SeasonEvent({ lang: 'vi', children: 'HERO' }) !== 'HERO';
  };
  // A clean public build, before the gift page is published.
  vi.stubEnv('SITE_INDEXABLE', 'true');
  publish();
  assert.deepEqual([await at('2027-01-04T09:00:00'), lanesNow.mock.calls.length], [false, 0]);
  publish('/send-gifts-from-vietnam');
  assert.equal(await at('2027-01-04T09:00:00'), true);
  // No schedule confirmed by the day HMV still means to: gone two weeks before Tết, and nobody is asked about lanes any more.
  assert.deepEqual([await at('2027-01-23T00:00:00'), lanesNow.mock.calls.length], [false, 0]);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'full' }, CA: { ...OPEN, status: 'closed' } }), false);
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...OPEN, status: 'full' }, CA: OPEN }), true);
  // The lanes tab cannot be read: nobody is invited on an old word.
  assert.equal(await at('2027-01-10T09:00:00', { US: { ...LANES.US, unread: true }, CA: { ...LANES.CA, unread: true } }), false);
});
