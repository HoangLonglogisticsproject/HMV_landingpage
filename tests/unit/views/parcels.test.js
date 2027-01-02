import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { publish } from '../../support/publish.js';
import { TestRouter } from '../../support/TestRouter.jsx';
import { EXPRESS, logisticsServices } from '@/data/logistics/services.js';
import { GIFTS_PATH, PAGES, PARCELS_PATH, localizePath, switchHref } from '@/i18n/routes.js';
import { openMenu } from '@/next/openImports.ts';
import { parcelsRoute } from '@/next/parcels/page.tsx';
import { situationOf } from '@/next/parcels/situation.js';
import { LANES } from '@/data/logistics/giftSeason.js';
import { EMPTY_CHOICE, EMPTY_PARCEL } from '@/features/parcels/rules.js';
import { ServiceStep } from '@/features/parcels/ServiceStep.jsx';
import { parcelWords } from '@/data/logistics/parcels.js';
import { BorderTradeView } from '@/views/brands/BorderTradeView.jsx';
import { GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView.jsx';
import { HomeView } from '@/views/home/HomeView.jsx';
import { parcelsMeta } from '@/views/meta.js';
import { ParcelStatusView } from '@/views/parcel-status/ParcelStatusView.jsx';
import { ParcelsView } from '@/views/parcels/ParcelsView.jsx';
import { PrivacyView } from '@/views/privacy/PrivacyView.jsx';

// The page of parcels both ways as the server sends it, and where the site leads to it. The journey itself is walked against the server's own
// handlers (tests/unit/features/parcels/ParcelJourney.test.js) and in a browser (tests/next/parcels.local-build.spec.js).
const { states } = await situationOf({});
const html = (lang, query = '', over) => renderToStaticMarkup(h(TestRouter, { path: `${localizePath(PARCELS_PATH, lang)}${query}` },
  h(ParcelsView, { lang, states, priced: ['out-US'], trial: false, intake: true, ...over })));
const checked = markup => [...markup.matchAll(/<input[^>]*name="parcel-way"[^>]*>/g)].map(([input]) => input).filter(input => /checked/.test(input)).map(input => input.match(/value="(\w+)"/)[1]);

afterEach(() => vi.unstubAllEnvs());

test('the first step in the page’s own HTML, in both languages: the direction, the places, the goods, the size; no price, no person, no promise', () => {
  for (const [lang, h1, other, freight] of [['en', 'International parcels', 'To Vietnam', '/contact?'], ['vi', 'Gửi hàng quốc tế', 'Gửi về Việt Nam', '/vi/contact?']]) {
    const page = html(lang);
    assert.match(page, new RegExp(`<h1[^>]*>${h1}</h1>`));
    assert.equal(page.match(/<h1/g).length, 1);
    // Company cargo has its own desk, and gifts their own page.
    for (const part of [other, `href="${freight}`, `href="${localizePath(GIFTS_PATH, lang)}"`]) assert.ok(page.includes(part), `${lang}: ${part}`);
    for (const id of ['parcel-vn', 'parcel-i0-kind', 'parcel-i0-name', 'parcel-kg', 'parcel-l', 'parcel-w', 'parcel-h', 'parcel-unsized']) assert.ok(page.includes(`id="${id}"`), id);
    assert.match(page, /<noscript>/);
    // What a parcel costs is asked for with the parcel; who it is from and to, only once the price has been seen.
    assert.doesNotMatch(page, /₫|VND|\d{2,3}\.000|HMV Express|data-trial|order-name/);
    assert.match(html(lang, '', { trial: true }), /data-trial/);
    const { title, description } = parcelsMeta(lang);
    assert.ok(title.length <= 60 && description.length >= 70 && description.length <= 160, `${title.length} ${description.length}`);
  }
});

test('the charged weight is the chosen package’s; where packages weigh the parcel differently, the page says whose it is, and which saves nothing', () => {
  const pack = (id, billed, divisor) => ({ id, price: 1_000_000, days: [7, 10], includes: [], suggested: false, limits: { kg: 20, longest: null }, weight: { actual: 2, volume: 12_000 / divisor, billed, divisor } });
  const step = (packages, pkg = '', left = []) => renderToStaticMarkup(h(ServiceStep, {
    c: parcelWords('vi'), lang: 'vi', parcel: { ...EMPTY_PARCEL, country: 'US', vn: 'tp-ho-chi-minh', region: 'CA', kg: '2', l: '30', w: '20', h: '20' },
    quote: { status: 'priced', reasons: [], at: 0, until: 86_400_000, packages, left, surcharges: [], addOns: [], fees: [] }, choice: { ...EMPTY_CHOICE, pkg }, summary: button => button,
  }));
  assert.match(step([pack('economy', 2, 6000), pack('priority', 2, 6000)]), />Cước tính cho 2 kg</);
  const differ = [pack('economy', 2.4, 5000), pack('priority', 2.5, 5500)];
  assert.match(step(differ), />Economy: Cước tính cho 2,4 kg<.*÷ 5\.000 = 2,4 kg/);
  assert.match(step(differ, 'priority'), />Priority: Cước tính cho 2,5 kg<.*÷ 5\.500 = 2,18 kg/);
  // One that would cost more than a better one is not among them, and the page says so.
  assert.match(step([pack('priority', 2, 6000)], '', [{ id: 'economy', why: 'dearer' }]), /data-left="economy">Economy không rẻ hơn cho kiện này\.</);
});

test('a link without a direction is one from Vietnam; the link’s source never sets it', () => {
  assert.deepEqual(checked(html('vi')), ['out']);
  assert.deepEqual(checked(html('vi', '?from=home_destination&to=kr')), ['out']);
  assert.deepEqual(checked(html('vi', '?from=in')), ['out']);
  assert.deepEqual(checked(html('vi', '?way=in&to=kr')), ['in']);
  assert.deepEqual(checked(html('vi', '?way=constructor')), ['out']);
});

test('a prepared page: 404 and named nowhere on the public site, shown on a review copy; published, it is both', async () => {
  const route = parcelsRoute('vi');
  const visit = () => route.Page({ searchParams: Promise.resolve({}) });
  const logistics = () => renderToStaticMarkup(h(TestRouter, { path: '/logistics' }, h(BorderTradeView, { lang: 'en', gifts: true, parcels: openMenu().parcels })));
  assert.ok(!PAGES.includes(PARCELS_PATH), 'HMV has not approved it');
  vi.stubEnv('VERCEL_ENV', 'production');
  await assert.rejects(visit, /NEXT_HTTP_ERROR_FALLBACK;404/);
  assert.throws(route.generateMetadata, /NEXT_HTTP_ERROR_FALLBACK;404/);
  assert.equal(openMenu().parcels, false);
  assert.ok(!logistics().includes(PARCELS_PATH));
  publish(PARCELS_PATH);
  assert.equal(openMenu().parcels, true);
  assert.ok((await visit()).props.parcels);
  publish();
  vi.stubEnv('VERCEL_ENV', 'preview');
  const { props } = await visit();
  assert.equal(props.desk, false);
  assert.ok(logistics().includes(`${PARCELS_PATH}?from=logistics`));
  assert.match(String(route.generateMetadata().alternates.canonical), /\/vi\/gui-hang-quoc-te$/);
});

test('every page that leads here does so once it is open, with what the visitor has said there; until then each leads where it did', () => {
  const links = (path, view) => [...renderToStaticMarkup(h(TestRouter, { path }, view)).matchAll(/href="([^"]*)"/g)].map(([, href]) => href.replaceAll('&amp;', '&'));
  const PAGE = localizePath(PARCELS_PATH, 'vi');
  const home = parcels => links('/vi', h(HomeView, { lang: 'vi', articles: [], parcels }));
  const gifts = parcels => links('/vi/gui-qua-tu-viet-nam?to=jp&as=sender&utm_source=zalo', h(GiftParcelsView, { lang: 'vi', now: Date.parse('2027-01-10T09:00:00+07:00'), live: false, lanes: LANES, hint: { route: 'JP', role: 'sender', from: '' }, trial: false, intake: true, photo: null, parcels }));
  const status = parcels => links('/vi/tinh-trang-kien-hang', h(ParcelStatusView, { lang: 'vi', intake: true, trial: false, parcels }));
  assert.deepEqual([home, gifts, status].map(page => page(true).filter(href => href.startsWith(PAGE))), [[`${PAGE}?from=home_hero`], [`${PAGE}?from=gifts&way=out&to=jp&as=sender`], [`${PAGE}?from=status`]]);
  for (const page of [home, gifts, status]) assert.ok(!page(false).some(href => href.startsWith(PAGE)));
  assert.ok(status(false).includes(localizePath(GIFTS_PATH, 'vi')));
});

test('in season both directions say the campaign, and neither that the parcel arrives before Tết; after it, neither word is there', async () => {
  const at = async (time, query) => html('vi', query, { states: (await situationOf({ at: time })).states });
  // Of a lane HMV supplies, that its schedule is still to be confirmed; of one it does not, that the route is, and no schedule at all.
  for (const [query, line] of [['?way=out&to=us', /Lịch và hạn giao kiện chờ xác nhận/], ['?way=in&to=us', /HMV chưa xác nhận tuyến này\..*?<\/output>/]]) {
    const season = await at('2027-01-10T09:00', query);
    assert.match(season, /data-season="true"[^>]*>Gửi Tết Việt, gần nhau hơn\./, query);
    assert.match(season, line, query);
    assert.equal(/Lịch và hạn giao kiện/.test(season), query.includes('way=out'), query);
    assert.doesNotMatch(season, /kịp Tết|trước Tết/, query);
    assert.doesNotMatch(await at('2027-02-10T09:00', query), /Tết|data-season|Lịch và hạn giao kiện/, query);
  }
});

test('its address in the other language, with what the link carried', () => {
  assert.equal(localizePath(PARCELS_PATH, 'vi'), '/vi/gui-hang-quoc-te');
  assert.equal(switchHref('/vi/gui-hang-quoc-te', '?way=in&to=kr&utm_source=zalo', 'en'), `${PARCELS_PATH}?way=in&to=kr&utm_source=zalo`);
});

test('the parcels of individuals on /logistics: from Vietnam alone until the page of both ways may be shown, and never cargo', () => {
  for (const lang of ['en', 'vi']) {
    const [before, after] = [false, true].map(open => logisticsServices(lang, open).items.find(({ id }) => id === EXPRESS));
    assert.notEqual(before.text, after.text);
    assert.match(after.text, lang === 'vi' ? /về Việt Nam/ : /to Vietnam/);
    assert.doesNotMatch(after.text, /cargo|freight|hàng hóa|container|giá/i);
    assert.deepEqual(logisticsServices(lang, true).items.slice(0, 3), logisticsServices(lang).items.slice(0, 3));
  }
});

test('the privacy notice says what a registration adds, as a draft and only where one can be made', () => {
  for (const [lang, title, draft] of [['en', 'When you register an international parcel', 'Draft text'], ['vi', 'Khi bạn đăng ký gửi kiện quốc tế', 'Bản nháp']]) {
    const notice = parcels => renderToStaticMarkup(h(TestRouter, { path: localizePath('/privacy', lang) }, h(PrivacyView, { lang, parcels })));
    assert.ok(!notice(false).includes(title));
    assert.match(notice(true), new RegExp(`<h2>${title}</h2><p><strong>${draft}`));
  }
});
