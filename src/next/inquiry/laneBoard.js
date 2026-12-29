/* global process -- the server environment: GIFT_LANES_TAB and the sheet's service account */
import { LANES } from '@/data/logistics/giftSeason';
import { vietnamDay } from '@/features/gift-parcels/season';
import { isPreview } from './intake';
import { privateKeyFrom, sheetTarget, tableReader } from './sheets';

// The lanes as operations close them by hand, without a deployment: a small tab of the logistics sheet (GIFT_LANES_TAB), one row per
// lane: `Lane` (US, AU, CA), `Status` (open, full, closed), `Updated By` and `Updated At` (Vietnam time). It only ever narrows what
// giftSeason.js allows, one lane at a time: no cell opens a lane the site has not confirmed. Without the variable nothing is read and
// giftSeason.js decides alone.

/** How long an answer serves the pages, and the requests being sent. */
export const FRESH_MS = 15_000;
export const SENDING_MS = 3_000;
/** How long the last good answer still stands while the tab cannot be read. After that no lane is confirmed. */
export const STALE_MS = 60_000;
const RETRY_MS = 5_000;

const word = cell => String(cell ?? '').trim().toLowerCase();

/** A time of the tab, in Vietnam, as people type it or as Sheets shows it: `2027-01-10 14:05` or `10/01/2027 14:05`; NaN for anything else. */
function timeOf(cell) {
  const text = String(cell ?? '').trim().replace(/^(\d\d?)\/(\d\d?)\/(\d{4})/, '$3-$2-$1');
  const [, ...parts] = /^(\d{4})-(\d\d?)-(\d\d?)[ T](\d\d?):(\d\d)/.exec(text) ?? [];
  const [year, month, day, hour, minute] = parts.map(Number);
  const at = Date.UTC(year, month - 1, day, hour - 7, minute);
  const exists = Number.isFinite(at) && vietnamDay(at) === [year, ...[month, day].map(n => String(n).padStart(2, '0'))].join('-');
  return exists ? at : Number.NaN;
}

/**
 * Each lane's word on the board. To close, the word is enough; `open` and `full` also need who wrote it and when, or the lane is not
 * confirmed (''), as without a row. Anything else than the three words closes; several rows of one lane take the strictest.
 */
export function wordsOf(rows, now) {
  const [laneAt, statusAt, byAt, whenAt] = ['lane', 'status', 'updated by', 'updated at'].map(name => (rows[0] ?? []).findIndex(cell => word(cell) === name));
  if (Math.min(laneAt, statusAt, byAt, whenAt) < 0) throw new Error('the lanes tab lacks one of its columns: Lane, Status, Updated By, Updated At');
  return id => {
    const mine = rows.slice(1).filter(row => word(row[laneAt]) === id.toLowerCase());
    const words = mine.map(row => word(row[statusAt]));
    if (words.some(said => said !== 'open' && said !== 'full')) return 'closed';
    if (!mine.length || !mine.every(row => word(row[byAt]) && timeOf(row[whenAt]) <= now)) return '';
    return words.includes('full') ? 'full' : 'open';
  };
}

/** One lane after the board's word; a lane the board does not confirm waits. */
function narrowed(lane, said) {
  if (said === 'open' || lane.status === 'closed') return lane;
  if (said === 'closed') return { ...lane, status: 'closed' };
  if (said === 'full' && lane.status === 'open') return { ...lane, status: 'full' };
  return said === 'full' ? lane : { ...lane, status: 'pending' };
}
const narrow = (lanes, wordFor) => Object.fromEntries(Object.entries(lanes).map(([id, lane]) => [id, narrowed(lane, wordFor(id))]));

function readerFrom(env) {
  const target = sheetTarget(env.GOOGLE_SHEETS_CONSOL_ID, env.GIFT_LANES_TAB);
  const privateKey = privateKeyFrom(env.GOOGLE_SHEETS_PRIVATE_KEY ?? '');
  if (!target || !env.GOOGLE_SHEETS_CLIENT_EMAIL || !privateKey.includes('PRIVATE KEY')) return async () => { throw new Error('no sheet is configured for the lanes tab'); };
  return tableReader({ target, cells: 'A1:Z50', email: env.GOOGLE_SHEETS_CLIENT_EMAIL, privateKey, timeoutMs: 3_000 });
}

/** Whether operations' tab is read on this deployment: never on a Vercel Preview. */
export const hasLaneBoard = env => Boolean(env.GIFT_LANES_TAB) && !isPreview(env);

/**
 * The lanes now, as `(maxAge) => Promise<lanes>`: an answer read less than `maxAge` ago is shared by the requests of this server
 * instance. While the tab cannot be read the last one stands for a minute, then every lane is unconfirmed: a request could not be
 * stored on that sheet either. So a closed lane stops on every instance within SENDING_MS and one read of the tab, and at the latest
 * STALE_MS after the tab was last read.
 */
export function laneSource(env, { now = Date.now, read = readerFrom(env), lanes = LANES } = {}) {
  if (!hasLaneBoard(env)) return async () => lanes;
  const held = { wordFor: () => '', at: Number.NEGATIVE_INFINITY, retryAt: Number.NEGATIVE_INFINITY, said: '' };
  let asking = null;
  const ask = async () => {
    const started = now();
    try {
      const wordFor = wordsOf(await read(), started);
      Object.assign(held, { wordFor, at: started });
      // What the tab says, each time it changes: the lanes and their words, nobody's name.
      const said = Object.keys(lanes).map(id => `${id} ${wordFor(id) || 'not confirmed'}`).join(', ');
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
    return narrow(lanes, now() - held.at < STALE_MS ? held.wordFor : () => '');
  };
}

export const giftLanes = laneSource(process.env);
