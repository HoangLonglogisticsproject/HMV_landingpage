import { afterEach, beforeEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { generateKeyPairSync } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { FEATURED, destinationName } from '@/data/logistics/destinations.js';
import { requestOf, seasonAt } from '@/features/gift-parcels/season.js';
import { FRESH_MS, SENDING_MS, STALE_MS, boardState, hasLaneBoard, laneSource } from '@/next/inquiry/laneBoard.js';

const NOW = Date.parse('2027-01-04T09:00:00+07:00');
const OPEN = { listed: true, status: 'open', cutoff: '2027-01-31T17:00:00+07:00', yearRound: true, waitlist: false, updatedBy: 'test', updatedAt: '2026-12-29T08:00:00+07:00' };
const lanes = { US: OPEN, AU: OPEN, CA: OPEN };
const ON = { GIFT_LANES_TAB: 'Lanes' };
const HEAD = ['Lane', 'Status', 'Updated By', 'Updated At'];
const board = said => [HEAD, ...Object.entries(said).map(([lane, word]) => [lane, word, 'Tester', '04/01/2027 08:30'])];
const statesOf = async (source, now = NOW, maxAge = undefined) => Object.values(seasonAt(now, { lanes: await source(maxAge) }).lanes);
const states = (rows, over = {}) => statesOf(laneSource(ON, { read: async () => rows, lanes: { ...lanes, ...over }, now: () => NOW }));

beforeEach(() => { for (const level of ['error', 'warn']) vi.spyOn(console, level).mockImplementation(() => {}); });
afterEach(() => vi.restoreAllMocks());

test('one word closes one lane, and the two others stay as they are', async () => {
  assert.deepEqual(await states(board({ US: 'open', AU: 'open', CA: 'open' })), ['season', 'season', 'season']);
  assert.deepEqual(await states(board({ US: 'closed', AU: 'open', CA: 'open' })), ['closed', 'season', 'season']);
  assert.deepEqual(await states(board({ us: ' Open ', AU: 'FULL', CA: 'open' })), ['season', 'full', 'season']);
});

test('a slip never leaves a lane open: an unknown word closes, two rows take the strictest, no row is not confirmed', async () => {
  assert.deepEqual(await states(board({ US: 'opne', AU: '', CA: 'open' })), ['closed', 'closed', 'season']);
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open' }), ['US', 'closed'], ['AU', 'full', 'Tester', '2027-01-04 08:40']]), ['closed', 'full', 'pending']);
});

test('to stop, one word is enough; to go on, the row also says who wrote it and when, in Vietnam time, never ahead of the clock', async () => {
  const us = async (...row) => (await states([...board({ AU: 'open', CA: 'open' }), ['US', ...row]]))[0];
  assert.deepEqual([await us('closed'), await us('full')], ['closed', 'full']);
  for (const when of ['04/01/2027 09:00', '4/1/2027 9:00', '2027-01-04 09:00', '2027-01-04T08:59:59', ' 04/01/2027  08:30:00 ']) assert.equal(await us('open', 'Tester', when), 'season', when);
  for (const row of [['open'], ['open', ' ', '04/01/2027 08:30'], ['open', 'Tester'], ['open', 'Tester', '04/01/2027 09:01']]) assert.equal(await us(...row), 'pending', JSON.stringify(row));
});

test('the row TET ends the event and touches no lane; without it, or with "open", the site decides; the site cannot be overruled into one', async () => {
  const seen = async (rows, over = {}) => seasonAt(NOW, { lanes: await laneSource(ON, { read: async () => rows, lanes: { ...lanes, ...over }, now: () => NOW })() });
  const said = board({ US: 'open', AU: 'full', CA: 'closed' });
  const running = await seen(said);
  assert.deepEqual([running.season, running.lanes], [true, { US: 'season', AU: 'full', CA: 'closed' }]);
  for (const name of ['TET', 'Tết', 'tet', 'Event', 'Sự kiện']) for (const word of ['off', 'stop', 'closed', 'tắt', 'opne', '']) {
    const ended = await seen([...said, [name, word]]);
    assert.deepEqual([ended.season, ended.lanes, ended.taking], [false, { US: 'regular', AU: 'regular', CA: 'closed' }, true], `${name} ${word}`);
  }
  for (const word of ['open', ' Open ']) assert.equal((await seen([...said, ['TET', word]])).season, true, word);
  // Of two rows the one that stops counts.
  assert.equal((await seen([...said, ['TET', 'open'], ['TET', 'off']])).season, false);
});

test('while the tab cannot be read, an event that was ended does not come back, and no lane opens', async () => {
  let clock = NOW;
  const read = vi.fn(async () => [...board({ US: 'open', AU: 'open', CA: 'closed' }), ['TET', 'off']]);
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await source();
  read.mockRejectedValue(new Error('slow'));
  for (const later of [FRESH_MS, STALE_MS, 10 * STALE_MS]) {
    clock = NOW + later;
    const now = seasonAt(clock, { lanes: await source() });
    assert.deepEqual([now.season, now.lanes.CA], [false, 'closed'], String(later));
  }
});

test('a time that does not exist, or with anything after it, is no time: 07:75, 08:30abc, 08:30 PM, 24:00, 30 February', async () => {
  const at = when => states([HEAD, ...['US', 'AU', 'CA'].map(lane => [lane, 'open', 'Tester', when])]);
  for (const when of ['04/01/2027 07:75', '04/01/2027 08:30abc', '04/01/2027 08:30 PM', '03/01/2027 24:00', '03/01/2027 08:30:61', '30/02/2026 08:30', '2026-13-01 08:30', '04/01/2027', '08:30', 'sáng nay', '04-01-2027 08:30', '04/01/27 08:30', '46026.35']) {
    assert.deepEqual(await at(when), ['pending', 'pending', 'pending'], when);
  }
  assert.deepEqual(await at('04/01/2027 08:30'), ['season', 'season', 'season']);
});

test('a time ahead of the clock counts only once it has come', async () => {
  let clock = NOW;
  const source = laneSource(ON, { read: async () => [HEAD, ['US', 'open', 'Tester', '04/01/2027 09:30']], lanes: { US: OPEN }, now: () => clock });
  assert.deepEqual(await statesOf(source, clock, 0), ['pending']);
  clock += 30 * 60_000;
  assert.deepEqual(await statesOf(source, clock, 0), ['season']);
});

test('people write a lane as they say it; a row that stops a lane nobody knows by that name holds them all until it is corrected', async () => {
  for (const name of ['US', 'us', 'USA', 'U.S.', 'United States', 'Mỹ', 'mỹ ', 'Hoa Kỳ']) assert.deepEqual(await states([...board({ US: 'open', AU: 'open', CA: 'open' }), [name, 'closed']]), ['closed', 'season', 'season'], name);
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open', CA: 'open' }), ['Úc', 'full'], ['Ca-na-đa', 'closed']].filter(([lane]) => lane !== 'Ca-na-đa')), ['season', 'full', 'season']);
  // "Closed", for a lane that could be any of them: what is open waits, what is stopped stays stopped.
  for (const name of ['tuyến X', '', 'constructor']) assert.deepEqual(await states([...board({ US: 'open', AU: 'full', CA: 'open' }), [name, 'closed']]), ['pending', 'full', 'pending'], name);
  // A country without a lane of its own stops alone; one name that can be two countries ("My") stops both.
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open', CA: 'open' }), ['UK', 'closed']]), ['season', 'season', 'season', 'closed']);
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open', CA: 'open' }), ['My', 'closed']]), ['closed', 'season', 'season', 'closed']);
  // A note, or a word that stops nothing.
  assert.deepEqual(await states([...board({ US: 'open', AU: 'open', CA: 'open' }), ['UK', 'open'], ['Tuyến do Ms A phụ trách'], []]), ['season', 'season', 'season']);
});

test('each of the nine stops alone, by its code or its name in either language, with or without accents; Malaysia is not Mỹ', async () => {
  const lanesOf = rows => laneSource(ON, { read: async () => [HEAD, ...rows], now: () => NOW })();
  const stopped = async name => {
    const now = seasonAt(NOW, { lanes: await lanesOf([[name, 'closed', 'Tester', '2027-01-04 08:00']]) });
    return [...FEATURED, 'MY', 'TW'].filter(id => requestOf(now, id) === null);
  };
  for (const id of FEATURED) for (const name of [id, id.toLowerCase(), destinationName(id, 'en'), destinationName(id, 'vi'), destinationName(id, 'vi').normalize('NFD')]) assert.deepEqual(await stopped(name), [id], name);
  for (const [name, id] of [['Anh', 'GB'], ['Han Quoc', 'KR'], ['Nhat Ban', 'JP'], ['Duc', 'DE'], ['Phap', 'FR'], ['Uc', 'AU'], ['USA', 'US'], ['Hoa Ky', 'US'], ['Mỹ', 'US'], ['MỸ', 'US'], [' US ', 'US'], ['MY', 'MY'], [' MY ', 'MY'], ['Malaysia', 'MY'], ['malaysia', 'MY'], ['Mã Lai', 'MY']]) assert.deepEqual(await stopped(name), [id], name);
  // Without its accent, and not in a code's capitals: nobody can tell which was meant, so neither goes on.
  for (const name of ['My', 'my']) assert.deepEqual(await stopped(name), ['US', 'MY'], name);
});

test('the tab narrows only: it opens no lane the site has not confirmed or has closed, and ends the Tết offer of any other', async () => {
  const all = board({ US: 'open', AU: 'open', CA: 'full' });
  assert.deepEqual(await states(all, { US: { ...OPEN, status: 'pending' }, AU: { ...OPEN, status: 'closed' }, CA: { ...OPEN, status: 'pending' } }), ['pending', 'closed', 'full']);
  assert.deepEqual(await states(all, { US: { ...OPEN, updatedBy: '' } }), ['pending', 'season', 'full']);
  assert.deepEqual(await states(all, { US: { ...OPEN, cutoff: '2027-01-01T00:00:00+07:00' }, CA: { ...OPEN, status: 'closed' } }), ['late', 'season', 'closed']);
});

test('“full” on every lane ends the Tết offer and keeps the ordinary service that is confirmed; “closed” stops both', async () => {
  const now = async (word, signed = true) => {
    const rows = signed ? board({ US: word, CA: word }) : [HEAD, ['US', word], ['CA', word]];
    const at = seasonAt(NOW, { lanes: await laneSource(ON, { read: async () => rows, lanes: { US: OPEN, CA: { ...OPEN, yearRound: false } }, now: () => NOW })() });
    return [at.season, ['US', 'CA'].some(id => requestOf(at, id)), at.terms.US.regular, at.terms.CA.regular];
  };
  assert.deepEqual(await now('open'), [true, true, true, false]);
  assert.deepEqual(await now('full'), [false, true, true, false]);
  assert.deepEqual(await now('closed'), [false, false, false, false]);
  // Not signed: the Tết offer ends all the same, and no parcel is taken on nobody's word; a question still is.
  assert.deepEqual(await now('full', false), [false, true, false, false]);
});

test('the row “Others” stops every country without a lane of its own, and no lane; an unreadable row that stops something stops them too', async () => {
  const seen = async rows => seasonAt(NOW, { lanes: await laneSource(ON, { read: async () => [...board({ US: 'open', AU: 'open', CA: 'open' }), ...rows], lanes, now: () => NOW })() });
  for (const name of ['Others', 'Nước khác', 'nơi khác']) {
    const now = await seen([[name, 'closed']]);
    assert.deepEqual([requestOf(now, 'TW'), requestOf(now, 'OTHER'), requestOf(now, 'US'), now.elsewhere], [null, null, 'lane', 'closed'], name);
  }
  const one = await seen([['Đài Loan', 'closed'], ['Others', 'open']]);
  assert.deepEqual([requestOf(one, 'TW'), requestOf(one, 'NZ')], [null, 'check']);
  assert.equal(requestOf(await seen([['tuyến X', 'closed']]), 'NZ'), null);
});

test('“check”: HMV no longer vouches for the lane; requests come in, as a question about the route, with no offer for Tết; it opens nothing, and stops nothing', async () => {
  const seen = async (rows, over = {}) => seasonAt(NOW, { lanes: await laneSource(ON, { read: async () => rows, lanes: { ...lanes, ...over }, now: () => NOW })() });
  const all = { US: 'open', AU: 'open', CA: 'open' };
  for (const word of ['check', ' Check ', 'CHECK']) {
    const now = await seen(board({ ...all, US: word }));
    assert.deepEqual([requestOf(now, 'US'), now.lanes.US, now.terms.US.regular, requestOf(now, 'AU'), now.lanes.AU], ['check', 'pending', false, 'lane', 'season'], word);
  }
  // Without a signature too; of two rows the one that says less counts, and a stop is a stop.
  const asked = async rows => requestOf(await seen([...board({ AU: 'open', CA: 'open' }), ...rows]), 'US');
  assert.equal(await asked([['US', 'check']]), 'check');
  assert.equal(await asked([['US', 'open', 'Tester', '04/01/2027 08:30'], ['US', 'check']]), 'check');
  assert.equal(await asked([['US', 'closed'], ['US', 'check']]), null);
  // A lane the site closed stays closed; "open" makes none of one it has not confirmed.
  assert.equal(requestOf(await seen(board({ ...all, US: 'check' }), { US: { ...OPEN, status: 'closed' } }), 'US'), null);
  assert.equal(requestOf(await seen(board(all), { US: { ...OPEN, supplied: false } }), 'US'), 'check');
  // Every other country is looked into first anyway.
  for (const name of ['Others', 'New Zealand']) assert.equal(requestOf(await seen([...board(all), [name, 'check']]), 'NZ'), 'check', name);
});

test('read once for the pages of a quarter of a minute, and again for a request being sent', async () => {
  let clock = NOW;
  let rows = board({ US: 'open', AU: 'open', CA: 'open' });
  const read = vi.fn(async () => rows);
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await Promise.all([source(), source(), source()]);
  rows = board({ US: 'closed', AU: 'open', CA: 'open' });
  clock += SENDING_MS;
  assert.deepEqual(await statesOf(source), ['season', 'season', 'season']);
  assert.equal(read.mock.calls.length, 1);
  // The request finds the lane closed, and from then on so does the page.
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['closed', 'season', 'season']);
  assert.deepEqual(await statesOf(source), ['closed', 'season', 'season']);
  assert.equal(read.mock.calls.length, 2);
  clock += FRESH_MS;
  await source();
  assert.equal(read.mock.calls.length, 3);
  // The log tells the lanes and their words, once for each change, and nobody's name.
  assert.deepEqual(vi.mocked(console.warn).mock.calls.flat(), ['gift lanes: the tab says US open, AU open, CA open', 'gift lanes: the tab says US closed, AU open, CA open']);
});

test('two server instances: each finds a closed lane by itself, for the next request it is sent', async () => {
  let clock = NOW;
  let rows = board({ US: 'open', AU: 'open', CA: 'open' });
  const [one, two] = [1, 2].map(() => laneSource(ON, { read: async () => rows, lanes, now: () => clock }));
  await Promise.all([one(SENDING_MS), two(SENDING_MS)]);
  rows = board({ US: 'closed', AU: 'open', CA: 'open' });
  clock += SENDING_MS;
  for (const source of [one, two]) assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['closed', 'season', 'season']);
});

test('unreadable: the last answer stands for a minute; then no lane takes anything, and what was stopped stays stopped; it recovers by itself', async () => {
  let clock = NOW;
  let fails = false;
  const read = vi.fn(async () => { if (fails) throw new Error('503'); return board({ US: 'open', AU: 'closed', CA: 'full' }); });
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await source();
  fails = true;
  clock += STALE_MS - 1;
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['season', 'closed', 'full']);
  // Not asked again by every request meanwhile.
  await source(SENDING_MS);
  assert.equal(read.mock.calls.length, 2);
  clock += 1;
  assert.deepEqual(await statesOf(source, NOW, SENDING_MS), ['pending', 'closed', 'full']);
  const unread = seasonAt(NOW, { lanes: await source() });
  assert.deepEqual([unread.season, unread.taking], [false, false]);
  fails = false;
  clock += FRESH_MS;
  assert.deepEqual(await statesOf(source), ['season', 'closed', 'full']);
});

test('a tab without its columns, or a sheet that is not configured, confirms no lane', async () => {
  assert.deepEqual(await states([['US', 'open']]), ['pending', 'pending', 'pending']);
  assert.deepEqual(await states([]), ['pending', 'pending', 'pending']);
  assert.deepEqual(await statesOf(laneSource(ON, { lanes, now: () => NOW })), ['pending', 'pending', 'pending']);
});

test('what the guide says of “full” and of a misspelt name: “full” still takes questions, only “closed” stops; a misspelt “closed” stops no lane, but every other country', async () => {
  const all = Object.fromEntries(FEATURED.map(id => [id, 'open']));
  const seen = async (said, more = []) => {
    const now = await laneSource(ON, { read: async () => [...board({ ...all, ...said }), ...more], now: () => NOW })();
    const at = seasonAt(NOW, { lanes: now });
    return { tab: boardState(ON, now), stopped: [...FEATURED, 'MY', 'TW'].filter(id => requestOf(at, id) === null), states: FEATURED.map(id => at.lanes[id]) };
  };
  assert.deepEqual((await seen({ JP: 'full' })).stopped, []);
  assert.deepEqual((await seen({}, [['JP', 'full']])).stopped, [], 'not signed');
  assert.deepEqual((await seen({ MY: 'full' })).stopped, []);
  assert.deepEqual((await seen({ JP: 'closed' })).stopped, ['JP']);
  for (const word of ['closed', 'full']) {
    assert.deepEqual((await seen({ Others: word })).stopped, ['MY', 'TW'], word);
    const slip = await seen({}, [['Jappan', word]]);
    assert.deepEqual([slip.tab, slip.stopped, new Set(slip.states)], ['check', ['MY', 'TW'], new Set(['pending'])], word);
  }
  assert.equal((await seen({}, [['Jappan', 'open']])).tab, 'on');
});

test('the US and Malaysia, each with a row: one word on either never touches the other', async () => {
  const seen = async (us, my) => {
    const now = seasonAt(NOW, { lanes: await laneSource(ON, { read: async () => [...board({ AU: 'open', CA: 'open' }), us, my], lanes, now: () => NOW })() });
    return [requestOf(now, 'US'), requestOf(now, 'MY')];
  };
  for (const us of ['US', 'Mỹ']) for (const my of ['MY', 'Malaysia']) {
    assert.deepEqual(await seen([us, 'closed'], [my, 'open']), [null, 'check'], `${us} ${my}`);
    assert.deepEqual(await seen([us, 'open'], [my, 'closed']), ['lane', null], `${us} ${my}`);
  }
});

test('what operations check from outside: no tab, in service, a row to correct, not readable; it is in no way more than one word', async () => {
  const stateOf = async (read, env = ON) => boardState(env, await laneSource(env, { read, lanes, now: () => NOW })());
  const good = board({ US: 'open', AU: 'closed', CA: 'full' });
  assert.equal(await stateOf(async () => good, {}), 'off');
  assert.equal(await stateOf(async () => good, { ...ON, VERCEL_ENV: 'preview' }), 'off');
  assert.equal(await stateOf(async () => good), 'on');
  assert.equal(await stateOf(async () => [...good, ['MY', 'closed'], ['Others', 'closed'], ['My', 'open']]), 'on');
  for (const name of ['tuyến X', 'My']) assert.equal(await stateOf(async () => [...good, [name, 'closed']]), 'check', name);
  assert.equal(await stateOf(async () => { throw new Error('no such tab'); }), 'error');
  assert.equal(await stateOf(async () => [['US', 'open']]), 'error');
});

test('unreadable after every lane was closed by hand: still an error, and no other country is taken', async () => {
  let clock = NOW;
  const read = vi.fn(async () => board({ US: 'closed', AU: 'closed', CA: 'closed' }));
  const source = laneSource(ON, { read, lanes, now: () => clock });
  await source();
  read.mockRejectedValue(new Error('503'));
  clock += STALE_MS;
  const now = await source();
  assert.equal(boardState(ON, now), 'error');
  assert.equal(seasonAt(clock, { lanes: now }).elsewhere, 'closed');
});

test('the template as it is handed over, nobody\'s name and no time on it: in service, every country answers questions, and no schedule is confirmed by it', async () => {
  const [head, ...rows] = readFileSync('docs/inbound/TRADE_DESK_DELIVERY.md', 'utf8').replaceAll('\r', '').split('```csv\n')[1].split('\n```')[0].split('\n').map(line => line.split(','));
  const at = async (body, over = {}) => {
    const now = await laneSource(ON, { read: async () => [head, ...body], now: () => NOW, ...over })();
    return { ...seasonAt(NOW, { lanes: now }), tab: boardState(ON, now) };
  };
  const now = await at(rows);
  assert.deepEqual([now.tab, now.season, now.elsewhere, Object.keys(now.lanes)], ['on', true, 'check', FEATURED]);
  for (const id of FEATURED) assert.deepEqual([now.lanes[id], now.terms[id].advice, now.terms[id].cutoff, requestOf(now, id)], ['pending', true, null, 'lane'], id);
  assert.equal(requestOf(now, 'MY'), 'check');
  // Each row stops its own country and no other.
  for (const [name] of rows.slice(0, 10)) {
    const id = name === 'Malaysia' ? 'MY' : name;
    const one = await at(rows.map(([lane, word, ...rest]) => [lane, lane === name ? 'closed' : word, ...rest]));
    assert.deepEqual([...FEATURED, 'MY', 'TW'].filter(place => requestOf(one, place) === null), [id], name);
  }
  // Once HMV has confirmed a schedule on the site, the row must be signed for it to show; until then the lane still advises.
  const confirmed = { lanes: { US: OPEN } };
  assert.deepEqual([(await at(rows, confirmed)).lanes.US, requestOf(await at(rows, confirmed), 'US')], ['pending', 'lane']);
  assert.equal((await at([['US', 'open', 'Tester', '2027-01-04 08:00']], confirmed)).lanes.US, 'season');
});

test('without the variable, and on a Vercel Preview whatever it was given, nothing is read', async () => {
  const read = vi.fn();
  for (const env of [{}, { GIFT_LANES_TAB: '' }, { ...ON, VERCEL_ENV: 'preview' }, { ...ON, VERCEL_ENV: 'development' }]) {
    assert.equal(hasLaneBoard(env), false);
    assert.equal(await laneSource(env, { read, lanes })(), lanes);
  }
  assert.equal(read.mock.calls.length, 0);
  assert.equal(hasLaneBoard({ ...ON, VERCEL_ENV: 'production' }), true);
});

test('the tab is read from the logistics sheet with the service account of the leads', async () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  const asked = [];
  vi.stubGlobal('fetch', async url => {
    asked.push(decodeURIComponent(String(url)));
    return Response.json(asked.length === 1 ? { access_token: 'stand-in', expires_in: 3600 } : { values: board({ US: 'full', AU: 'open', CA: 'open' }) });
  });
  const env = { ...ON, GOOGLE_SHEETS_CONSOL_ID: 'b'.repeat(44), GOOGLE_SHEETS_CLIENT_EMAIL: 'stand-in@example.iam.gserviceaccount.com', GOOGLE_SHEETS_PRIVATE_KEY: privateKey };
  assert.deepEqual(await statesOf(laneSource(env, { lanes, now: () => NOW })), ['full', 'season', 'season']);
  // Whole columns: a row below the fiftieth counts like any other.
  assert.ok(asked[1].endsWith(`/${'b'.repeat(44)}/values/'Lanes'!A:Z`), asked[1]);
  vi.unstubAllGlobals();
});
