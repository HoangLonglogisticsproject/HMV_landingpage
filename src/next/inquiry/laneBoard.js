/* global process -- the server environment: GIFT_LANES_TAB, INBOUND_LANES_TAB and the sheet's service account */
import { DESTINATION_IDS, destinationsNamed, isDestination } from '@/data/logistics/destinations';
import { LANES } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';
import { instant } from '@/features/gift-parcels/season';
import { own } from '@/lib/own';
import { isPreview } from './intake';
import { privateKeyFrom, sheetTarget, tableReader } from './sheets';

// The lanes as operations stop them by hand, without a deployment: a small tab of the logistics sheet (GIFT_LANES_TAB), one row per
// lane: `Lane` (one of the nine lanes, or any country, by its name or code), `Status` (open, full, check, closed), `Updated By` and `Updated At` (Vietnam time). It only ever narrows what
// giftSeason.js allows, one lane at a time: no cell opens a lane the site has not confirmed. `check`: HMV can no longer say that it supplies the lane, and looks into
// the route first (requests still come in, without a word on a price or a schedule). The row `Others`
// stops every country without a lane of its own. One more row, `TET`, ends the event on the site and touches no lane. Without the variable nothing is read and
// giftSeason.js decides alone.

/** How long an answer serves the pages, and the requests being sent. */
export const FRESH_MS = 15_000;
export const SENDING_MS = 3_000;
/** How long the last good answer still stands while the tab cannot be read. After that no lane takes anything, and what was stopped stays so. */
export const STALE_MS = 60_000;
const RETRY_MS = 5_000;

/** A cell's letters, without accents, spaces or points: "Hoa Kỳ" is `hoaky`, "U.S." is `us`. */
const plain = cell => String(cell ?? '').normalize('NFD').toLowerCase().replaceAll(/[^a-z]/g, '');
/** The two rows that are no lane: the Tết event as a whole, and every country without a lane of its own. */
const EVENT = 'TET';
const OTHERS = 'OTHERS';
/** Asked of the board like a row: whether one of its rows stops something under a name that is no country's, or two countries'. */
const DOUBT = 'DOUBT';
/** What people write for these two, as `plain` leaves it. */
const ROW_NAMES = { tet: EVENT, event: EVENT, sukien: EVENT, sukientet: EVENT, tetevent: EVENT, other: OTHERS, others: OTHERS, othercountries: OTHERS, elsewhere: OTHERS, khac: OTHERS, noikhac: OTHERS, nuockhac: OTHERS, cacnuockhac: OTHERS };
/**
 * The rows' subjects a cell names. Two capital letters are a country's code, as in the tab's own rows: `MY` is Malaysia, `US` the United
 * States, and "Mỹ" with its accent the United States. "My", neither, can be read as two countries: a stop then stops both.
 */
function subjectsOf(cell) {
  const row = own(ROW_NAMES, plain(cell));
  if (row) return [row];
  const code = String(cell ?? '').trim();
  if (/^[A-Z]{2}$/.test(code) && isDestination(code)) return [code];
  const named = destinationsNamed(cell);
  return named.length ? named : destinationsNamed(plain(cell));
}

const TIME = /^(\d{4})-(\d\d?)-(\d\d?)[ T]+(\d\d?):(\d\d)(?::(\d\d))?$/;
/** A time of the tab, in Vietnam, as people type it or as Sheets shows it: `2027-01-10 14:05` or `10/01/2027 14:05:00`; NaN for anything else, whatever follows it. */
function timeOf(cell) {
  const parts = TIME.exec(String(cell ?? '').trim().replace(/^(\d\d?)\/(\d\d?)\/(\d{4})/, '$3-$2-$1'));
  if (!parts) return Number.NaN;
  const [year, month, day, hour, minute, second = '00'] = parts.slice(1).map(part => part?.padStart(2, '0'));
  return instant(`${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`);
}

const UNSAID = { word: '', signed: false };
/** The words of a row, from the least to the most it stops. Anything else is `closed`. */
const WORDS = ['open', 'full', 'check'];
/**
 * What the board says of each lane, as `id => ({ word, signed })`. `word`: '' without a row; anything else than WORDS is
 * `closed`; several rows of one lane take the strictest. `signed`: every row of the lane says who wrote it and when, not ahead of the clock:
 * a lane takes inquiries only then, and stops without it. A row that stops a lane nobody knows by that name may mean any of them: until it
 * is corrected none is signed, and no country without a lane is taken.
 */
export function wordsOf(rows, now) {
  const [laneAt, statusAt, byAt, whenAt] = ['lane', 'status', 'updatedby', 'updatedat'].map(name => (rows[0] ?? []).findIndex(cell => plain(cell) === name));
  if (Math.min(laneAt, statusAt, byAt, whenAt) < 0) throw new Error('the lanes tab lacks one of its columns: Lane, Status, Updated By, Updated At');
  const said = rows.slice(1).map(row => ({
    ids: subjectsOf(row[laneAt]),
    word: plain(row[statusAt]),
    signed: String(row[byAt] ?? '').trim() !== '' && timeOf(row[whenAt]) <= now,
  }));
  const unclear = said.some(({ ids, word }) => !ids.length && word !== '' && word !== 'open');
  const doubtful = unclear || said.some(({ ids, word }) => ids.length > 1 && word !== 'open');
  return id => {
    if (id === DOUBT) return { word: doubtful ? 'closed' : '', signed: false };
    // The country nobody can read may be one of these: they wait until the row is corrected.
    if (id === OTHERS && unclear) return { word: 'closed', signed: false };
    const mine = said.filter(row => row.ids.includes(id));
    if (!mine.length) return UNSAID;
    const words = mine.map(({ word }) => word);
    const signed = !unclear && mine.every(row => row.signed);
    if (words.some(word => !WORDS.includes(word))) return { word: 'closed', signed };
    return { word: WORDS.findLast(word => words.includes(word)), signed };
  };
}

/** Whether operations ended the event: any word on its row but `open`, signed or not. Without the row the site's own switch decides (giftSeason.js). */
const isEventOff = wordFor => !['', 'open'].includes(wordFor(EVENT).word);

/** What changes nothing for a country without a lane of its own: HMV looks into its route first anyway. */
const AS_IT_IS = ['', 'open', 'check'];
/** Whether operations stopped every country without a lane of its own, signed or not. */
const isElsewhereOff = wordFor => !AS_IT_IS.includes(wordFor(OTHERS).word);
/** The countries without a lane here that a row stops or calls full, as lanes the site does not offer. A word on any other changes nothing. */
const namedElsewhere = (wordFor, lanes) => Object.fromEntries(DESTINATION_IDS.filter(id => !Object.hasOwn(lanes, id)).map(id => [id, wordFor(id).word])
  .filter(([, word]) => !AS_IT_IS.includes(word))
  .map(([id, status]) => [id, { listed: false, status, cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' }]));

/** One lane after the board's word. `unread`: the board cannot be read now, and `word` is the last it said. */
function narrowed(lane, { word, signed }, unread) {
  if (word === 'closed') return { ...lane, status: 'closed', unread };
  // Not signed: the lane is not confirmed, and takes nothing. Nor is the schedule of one HMV has to look into again.
  const held = signed && !unread && word !== 'check' ? lane : { ...lane, updatedBy: '' };
  const status = word === 'full' && ['pending', 'open'].includes(lane.status) ? 'full' : lane.status;
  return { ...held, status, unread, ...(word === 'check' && { supplied: false }) };
}

function readerFrom(env) {
  const target = sheetTarget(env.GOOGLE_SHEETS_CONSOL_ID, env.GIFT_LANES_TAB);
  const privateKey = privateKeyFrom(env.GOOGLE_SHEETS_PRIVATE_KEY ?? '');
  if (!target || !env.GOOGLE_SHEETS_CLIENT_EMAIL || !privateKey.includes('PRIVATE KEY')) return async () => { throw new Error('no sheet is configured for the lanes tab'); };
  return tableReader({ target, cells: 'A:Z', email: env.GOOGLE_SHEETS_CLIENT_EMAIL, privateKey, timeoutMs: 3_000 });
}

/** Whether operations' tab is read on this deployment: never on a Vercel Preview. */
export const hasLaneBoard = env => Boolean(env.GIFT_LANES_TAB) && !isPreview(env);

/**
 * What operations can check from outside (GET /api/gift-lanes), in one word and nothing else of the configuration: 'off', no tab is read and
 * giftSeason.js decides alone; 'on', the tab is read; 'check', it is read and one of its rows stops something under a name that is no
 * country's or two countries'; 'error', it cannot be read and nothing is taken.
 */
export function boardState(env, lanes) {
  if (!hasLaneBoard(env)) return 'off';
  const some = flag => Object.values(lanes).some(lane => lane[flag] === true);
  if (some('unread')) return 'error';
  return some('doubt') ? 'check' : 'on';
}

/**
 * The lanes now, as `(maxAge) => Promise<lanes>`: an answer read less than `maxAge` ago is shared by the requests of this server
 * instance. While the tab cannot be read the last one stands for a minute, then no lane is confirmed (a request could not be stored on
 * that sheet either) and what operations had stopped stays stopped. So a closed lane stops on every instance within SENDING_MS and one
 * read of the tab, and at the latest STALE_MS after the tab was last read.
 */
export function laneSource(env, { now = Date.now, read = readerFrom(env), lanes = LANES } = {}) {
  if (!hasLaneBoard(env)) return async () => lanes;
  const held = { wordFor: _id => UNSAID, at: Number.NEGATIVE_INFINITY, retryAt: Number.NEGATIVE_INFINITY, said: '' };
  let asking = null;
  const ask = async () => {
    const started = now();
    try {
      const wordFor = wordsOf(await read(), started);
      Object.assign(held, { wordFor, at: started });
      // What the tab says, each time it changes: the lanes and their words, nobody's name.
      const said = Object.keys(lanes).map(id => {
        const { word, signed } = wordFor(id);
        return `${id} ${word || 'without a row'}${word && !signed ? ' (not signed)' : ''}`;
      }).concat(Object.entries(namedElsewhere(wordFor, lanes)).map(([id, { status }]) => `${id} ${status}`))
        .join(', ') + (isElsewhereOff(wordFor) ? ', every other country off' : '') + (isEventOff(wordFor) ? ', the Tết event off' : '');
      if (said !== held.said) console.warn(`gift lanes: the tab says ${said}`);
      held.said = said;
    } catch (error) {
      held.retryAt = now() + RETRY_MS;
      console.error(`gift lanes: the lanes tab was not read (${error instanceof Error ? error.message : error})`);
    }
    asking = null;
  };
  return async (maxAge = FRESH_MS) => {
    if (now() - held.at >= maxAge && now() >= held.retryAt) {
      asking ??= ask();
      await asking;
    }
    const unread = now() - held.at >= STALE_MS;
    const eventOff = isEventOff(held.wordFor);
    const othersOff = isElsewhereOff(held.wordFor);
    const doubt = held.wordFor(DOUBT).word !== '';
    const known = Object.entries(lanes).map(([id, lane]) => [id, { ...narrowed(lane, held.wordFor(id), unread), ...(eventOff && { eventOff }), ...(othersOff && { othersOff }), ...(doubt && { doubt }) }]);
    return { ...Object.fromEntries(known), ...namedElsewhere(held.wordFor, lanes) };
  };
}

export const giftLanes = laneSource(process.env);
/** The environment as the lanes to Vietnam read it: a tab of their own, INBOUND_LANES_TAB, once HMV makes it. */
export const inboundEnv = env => ({ ...env, GIFT_LANES_TAB: env.INBOUND_LANES_TAB });
/** The same for the lanes to Vietnam: without their tab nothing is read, and data/logistics/parcelLanes.js decides alone. */
export const inboundLanes = laneSource(inboundEnv(process.env), { lanes: INBOUND });
