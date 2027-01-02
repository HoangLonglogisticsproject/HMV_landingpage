import { useEffect, useState, useSyncExternalStore } from 'react';
import { DESTINATION_IDS, OTHER } from '@/data/logistics/destinations';
import { keepCountry, keepWay, keptCountry, keptWay } from '@/features/gift-parcels/chosen';
import { useSearchParams } from '@/lib/navigation';
import { own } from '@/lib/own';
import { RECORD_GIVEN } from '@/lib/measurementRules';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { CONSENTS, EMPTY_ORDER, UNDECLARED, orderTurned, readOrder } from './contract';
import { EMPTY_CHOICE, EMPTY_ITEM, EMPTY_PARCEL, elsewhere, readChoice, readParcel, turned } from './rules';

// The journey as it stands in this tab. The parcel and the choice are kept in the tab's storage: they stand after a reload, in the other language
// and on the way back from another page. The order names people, so it is in the page's memory alone and gone with it. The direction, the country and
// who the visitor is are in the address as well (`way`, `to`, `as`), as a link to the page says them; the step is the address's #place, so that Back
// leads to the step before.
const KEY = 'hmv_parcel';
// `notice`: why the price was worked out again, until the visitor chooses; `viewKey`: the key of the registration being sent; `touched`: the visitor
// has begun, which is when something is kept; `linked`: who they are is a link's word, not theirs.
const EMPTY = { place: '', from: '', parcel: EMPTY_PARCEL, choice: EMPTY_CHOICE, order: EMPTY_ORDER, notice: '', viewKey: '', touched: false, linked: false };
/** `as` in a link: who the visitor is. Somebody whose family sends is the one who receives. Who arranges it for two others has no word there. */
const ROLE_OF = { sender: 'sender', family: 'recipient' };
const AS = { sender: 'sender', recipient: 'family' };

/** Another way is another tariff, and so is another country: what was chosen on this one goes with it. */
export const AFRESH = { choice: EMPTY_CHOICE, notice: '' };
/** The parcel the other way, and its order: nobody has moved (contract.js orderTurned). */
export const facing = ({ parcel, order }, way) => ({ ...AFRESH, parcel: turned(parcel, way), order: orderTurned(order, way) });
/** To or from another country: other money, and from Vietnam another address to deliver to. */
export const abroad = ({ parcel, order }, country) => ({
  ...AFRESH, parcel: elsewhere(parcel, country), order: { ...order, ...UNDECLARED, ...(parcel.way === 'out' && { street: '', town: '' }) },
});

/** What the link says, over what the visitor has said before. What it leaves out stays as it was, but for who they are where only a link had said it. */
function arrive(state, address) {
  const named = address.get('to')?.toUpperCase();
  const country = named === OTHER || DESTINATION_IDS.includes(named) ? named : state.parcel.country;
  const way = ['out', 'in'].find(side => side === address.get('way')) ?? state.parcel.way;
  const role = own(ROLE_OF, address.get('as'));
  let next = { ...state, from: address.get('from') ?? state.from };
  if (way !== next.parcel.way) next = { ...next, ...facing(next, way) };
  if (country !== next.parcel.country) next = { ...next, ...abroad(next, country) };
  return { ...next, linked: role !== undefined, order: { ...next.order, role: role ?? (state.linked ? '' : next.order.role) } };
}

/** What this tab kept: checked field by field, because its storage is open to the visitor. */
function saved() {
  try {
    const { parcel, choice } = JSON.parse(sessionStorage.getItem(KEY));
    const read = readParcel(parcel);
    return { ...EMPTY, parcel: { ...read, items: read.items.length ? read.items : [EMPTY_ITEM] }, choice: readChoice(choice), touched: true };
  } catch {
    return EMPTY;
  }
}

/** The journey, once the page works; never set on the server. @type {typeof EMPTY | null} */
let held = null;
const listeners = new Set();
const subscribe = changed => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};

/** Changes the journey, as an event of the page does. */
export function keep(patch) {
  held = { ...(held ?? EMPTY), ...patch };
  if (held.touched) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ parcel: held.parcel, choice: held.choice }));
    } catch { /* No storage: until the page is loaded again. */ }
  }
  for (const changed of listeners) changed();
}

/**
 * The direction, the country and who the visitor is, as the journey has them now, in the page's address, beside the campaign and the source it came
 * with; the first two are also this tab's last word for its other pages (gift-parcels/chosen.js).
 */
function write(how, place) {
  const { parcel: { way, country }, order } = held;
  keepWay(way);
  if (country) keepCountry(country);
  const url = new URL(location.href);
  for (const [name, value] of Object.entries({ way, to: country.toLowerCase(), as: own(AS, order.role) })) if (value) url.searchParams.set(name, value); else url.searchParams.delete(name);
  url.hash = place;
  history[how](null, '', url.href);
}
/** Another direction, country or person, in the address of the same step. */
export const stay = () => write('replaceState', held.place);
/** To a step ('' is the first), or to a registration (`placeOf`); `instead`: Back does not lead here again. */
export function go(place, instead = false) {
  write(instead ? 'replaceState' : 'pushState', place);
  keep({ place });
}

/** The link to a registration has its code and its key as the address's #place. */
const LINK = /^HMV-P-\d{4}-[A-Z0-9]{6}\.[\w-]{8,}$/;
const DONE = /^done-(\d{1,3})$/;
const LINKS = 'hmv_parcel_links';
/** The registrations this tab has opened, by their links, in a browser that refuses storage. @type {string[]} */
let opened = [];
function openedHere() {
  try {
    const list = JSON.parse(sessionStorage.getItem(LINKS) ?? 'null');
    return Array.isArray(list) ? list : opened;
  } catch {
    return opened;
  }
}
/**
 * The #place of a registration in this tab: `done-1`, `done-2`… Never its code and key: whoever measures the site's visits reads the address by
 * themselves (src/next/Measurement.tsx), and a browser keeps it in its history. The link to share is on the page (Registration.jsx).
 */
export function placeOf(link) {
  const list = openedHere();
  opened = list.includes(link) ? list : [...list, link];
  try {
    sessionStorage.setItem(LINKS, JSON.stringify(opened));
  } catch { /* No storage: until the page is loaded again. */ }
  return `done-${opened.indexOf(link) + 1}`;
}
export const isDone = place => DONE.test(place);
/** The code and the key of the registration at a #place, or '' where this tab has opened none. */
export function linkAt(place) {
  const link = openedHere()[Number(DONE.exec(place)?.[1]) - 1];
  return LINK.test(link ?? '') ? link : '';
}

/** The #place of the address; a registration's link, which the page was opened with, is taken out of it as it is read. */
const place = () => {
  const said = location.hash.slice(1);
  return LINK.test(said) ? placeOf(said) : said;
};
/** The journey as this tab left it, between the ends the visitor spoke of last, here or on another page. */
const last = () => arrive(held ?? saved(), new URLSearchParams({ way: keptWay(), to: keptCountry() }));
const begin = address => {
  keep({ ...arrive(last(), address), place: place() });
  // Once the router listens to the address (its effect comes after this one's): it would put back the one the page was opened with.
  queueMicrotask(stay);
};
/** Back or Forward: the step is the address's; the parcel stays as the visitor last left it, and the address says so. */
const back = () => {
  const now = place();
  if (now === held?.place && now === location.hash.slice(1)) return;
  keep({ place: now });
  stay();
};
/** A registration's link put into the address of the open page (src/next/AnchorHistory.tsx). */
const given = ({ detail }) => {
  if (LINK.test(detail)) go(placeOf(detail), true);
};
const withoutConsents = order => Object.fromEntries(Object.entries(order).filter(([field]) => !CONSENTS.includes(field)));

/** The journey; on the server, and until the page works, what the link alone says. */
export function useJourney() {
  const address = useSearchParams();
  const [first] = useState(() => arrive(EMPTY, address));
  const state = useSyncExternalStore(subscribe, () => held ?? first, () => first);
  useEffect(() => {
    // The address as it is now: a page the router kept for Back was made for an older one.
    begin(new URLSearchParams(location.search));
    const page = location.pathname;
    // Back may lead to another page, whose address is not this one's to write.
    const moved = () => { if (location.pathname === page) back(); };
    const heard = Object.entries({ popstate: moved, hashchange: moved, [RECORD_GIVEN]: given });
    for (const [event, listener] of heard) window.addEventListener(event, listener);
    return () => {
      for (const [event, listener] of heard) window.removeEventListener(event, listener);
    };
  }, []);
  useLanguageHandoff('hmv_parcel_order', withoutConsents(state.order), kept => keep({ order: readOrder(withoutConsents(kept)) }));
  return state;
}
