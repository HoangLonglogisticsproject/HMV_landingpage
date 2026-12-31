/* global process -- the server environment: GIFT_LANES_TAB and the sheet's service account */
import { LANES } from '@/data/logistics/giftSeason';
import { instant } from '@/features/gift-parcels/season';
import { own } from '@/lib/own';
import { isPreview } from './intake';
import { privateKeyFrom, sheetTarget, tableReader } from './sheets';

// The lanes as operations stop them by hand, without a deployment: a small tab of the logistics sheet (GIFT_LANES_TAB), one row per
// lane: `Lane` (US, CA, AU), `Status` (open, full, closed), `Updated By` and `Updated At` (Vietnam time). It only ever narrows what
// giftSeason.js allows, one lane at a time: no cell opens a lane the site has not confirmed. One more row, `TET`, ends the event on the site
// and touches no lane. Without the variable nothing is read and
// giftSeason.js decides alone.

/** How long an answer serves the pages, and the requests being sent. */
export const FRESH_MS = 15_000;
export const SENDING_MS = 3_000;
/** How long the last good answer still stands while the tab cannot be read. After that no lane takes anything, and what was stopped stays so. */
export const STALE_MS = 60_000;
const RETRY_MS = 5_000;

/** A cell's letters, without accents, spaces or points: "Hoa Kỳ" is `hoaky`, "U.S." is `us`. */
const plain = cell => String(cell ?? '').normalize('NFD').toLowerCase().replaceAll(/[^a-z]/g, '');
/** The row that is no lane: the Tết event as a whole. */
const EVENT = 'TET';
/** What people write for a lane, as `plain` leaves it. */
const LANE_NAMES = { us: 'US', usa: 'US', unitedstates: 'US', my: 'US', hoaky: 'US', ca: 'CA', canada: 'CA', au: 'AU', australia: 'AU', uc: 'AU', tet: EVENT, event: EVENT, sukien: EVENT, sukientet: EVENT, tetevent: EVENT };

const TIME = /^(\d{4})-(\d\d?)-(\d\d?)[ T]+(\d\d?):(\d\d)(?::(\d\d))?$/;
/** A time of the tab, in Vietnam, as people type it or as Sheets shows it: `2027-01-10 14:05` or `10/01/2027 14:05:00`; NaN for anything else, whatever follows it. */
function timeOf(cell) {
  const parts = TIME.exec(String(cell ?? '').trim().replace(/^(\d\d?)\/(\d\d?)\/(\d{4})/, '$3-$2-$1'));
  if (!parts) return Number.NaN;
  const [year, month, day, hour, minute, second = '00'] = parts.slice(1).map(part => part?.padStart(2, '0'));
  return instant(`${year}-${month}-${day}T${hour}:${minute}:${second}+07:00`);
}

const UNSAID = { word: '', signed: false };
/**
 * What the board says of each lane, as `id => ({ word, signed })`. `word`: '' without a row; anything else than the three words is
 * `closed`; several rows of one lane take the strictest. `signed`: every row of the lane says who wrote it and when, not ahead of the clock:
 * a lane takes inquiries only then, and stops without it. A row that stops a lane nobody knows by that name may mean any of them: until it
 * is corrected none is signed.
 */
export function wordsOf(rows, now) {
  const [laneAt, statusAt, byAt, whenAt] = ['lane', 'status', 'updatedby', 'updatedat'].map(name => (rows[0] ?? []).findIndex(cell => plain(cell) === name));
  if (Math.min(laneAt, statusAt, byAt, whenAt) < 0) throw new Error('the lanes tab lacks one of its columns: Lane, Status, Updated By, Updated At');
  const said = rows.slice(1).map(row => ({
    id: own(LANE_NAMES, plain(row[laneAt])),
    word: plain(row[statusAt]),
    signed: String(row[byAt] ?? '').trim() !== '' && timeOf(row[whenAt]) <= now,
  }));
  const unclear = said.some(({ id, word }) => !id && word !== '' && word !== 'open');
  return id => {
    const mine = said.filter(row => row.id === id);
    if (!mine.length) return UNSAID;
    const words = mine.map(({ word }) => word);
    const signed = !unclear && mine.every(row => row.signed);
    if (words.some(word => word !== 'open' && word !== 'full')) return { word: 'closed', signed };
    return { word: words.includes('full') ? 'full' : 'open', signed };
  };
}

/** Whether operations ended the event: any word on its row but `open`, signed or not. Without the row the site's own switch decides (giftSeason.js). */
const isEventOff = wordFor => !['', 'open'].includes(wordFor(EVENT).word);

/** One lane after the board's word. `unread`: the board cannot be read now, and `word` is the last it said. */
function narrowed(lane, { word, signed }, unread) {
  if (word === 'closed') return { ...lane, status: 'closed' };
  // Not signed: the lane is not confirmed, and takes nothing.
  const held = signed && !unread ? lane : { ...lane, updatedBy: '' };
  const status = word === 'full' && ['pending', 'open'].includes(lane.status) ? 'full' : lane.status;
  return { ...held, status, unread };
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
      }).join(', ') + (isEventOff(wordFor) ? ', the Tết event off' : '');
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
    return Object.fromEntries(Object.entries(lanes).map(([id, lane]) => [id, { ...narrowed(lane, held.wordFor(id), unread), ...(eventOff && { eventOff }) }]));
  };
}

export const giftLanes = laneSource(process.env);
