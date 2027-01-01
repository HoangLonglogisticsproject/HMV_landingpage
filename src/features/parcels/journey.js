import { useEffect, useState, useSyncExternalStore } from 'react';
import { DESTINATION_IDS, OTHER } from '@/data/logistics/destinations';
import { keptCountry } from '@/features/gift-parcels/chosenCountry';
import { useSearchParams } from '@/lib/navigation';
import { own } from '@/lib/own';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { CONSENTS, EMPTY_ORDER, readOrder } from './contract';
import { EMPTY_CHOICE, EMPTY_ITEM, EMPTY_PARCEL, elsewhere, readChoice, readParcel, turned, wayOf } from './rules';

// The journey as it stands in this tab. The parcel and the choice are kept in the tab's storage: they stand after a reload, in the other language
// and on the way back from another page. The order names people, so it is in the page's memory alone and gone with it. The direction and the country
// are in the address as well (`way`, `to`), as a link to the page says them; the step is the address's #place, so that Back leads to the step before.
const KEY = 'hmv_parcel';
// `notice`: why the price was worked out again, until the visitor chooses; `viewKey`: the key of the registration being sent; `touched`: the visitor
// has begun, which is when something is kept.
const EMPTY = { place: '', from: '', parcel: EMPTY_PARCEL, choice: EMPTY_CHOICE, order: EMPTY_ORDER, notice: '', viewKey: '', touched: false };
/** `as` in a link: who the visitor is. Somebody abroad whose family sends is the one who receives. */
const ROLE_OF = { sender: 'sender', family: 'recipient' };

/** What the link says, over what the visitor has filled in already; a link that names no direction is one from Vietnam. */
function arrive(state, address) {
  const named = address.get('to')?.toUpperCase();
  const country = named === OTHER || DESTINATION_IDS.includes(named) ? named : state.parcel.country;
  const role = state.order.role || (own(ROLE_OF, address.get('as')) ?? '');
  return { ...state, from: address.get('from') ?? state.from, parcel: elsewhere(turned(state.parcel, wayOf(address.get('way'))), country), order: { ...state.order, role } };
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

/** The page's address with the direction and the country as they stand, beside the campaign and the source it came with. */
function addressAt(place) {
  const url = new URL(location.href);
  const said = { way: held.parcel.way === 'in' ? 'in' : '', to: held.parcel.country.toLowerCase() };
  for (const [name, value] of Object.entries(said)) if (value) url.searchParams.set(name, value); else url.searchParams.delete(name);
  url.hash = place;
  return url.href;
}
/** Another direction or country, in the address of the same step. */
export const stay = () => history.replaceState(null, '', addressAt(held.place));
/** To a step ('' is the first), or to a registration by its code and key; `instead`: Back does not lead here again. */
export function go(place, instead = false) {
  history[instead ? 'replaceState' : 'pushState'](null, '', addressAt(place));
  keep({ place });
}

const place = () => location.hash.slice(1);
/** The journey as this tab left it; a new one begins with the country the visitor chose on another page. */
const last = () => {
  const state = held ?? saved();
  return state.parcel.country ? state : { ...state, parcel: elsewhere(state.parcel, keptCountry()) };
};
const begin = address => keep({ ...arrive(last(), address), place: place() });
/** Back or Forward: the step is the address's; the parcel stays as the visitor last left it, and the address says so. */
const back = () => {
  if (place() === held?.place) return;
  keep({ place: place() });
  stay();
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
    window.addEventListener('popstate', back);
    window.addEventListener('hashchange', back);
    return () => {
      window.removeEventListener('popstate', back);
      window.removeEventListener('hashchange', back);
    };
  }, []);
  useLanguageHandoff('hmv_parcel_order', withoutConsents(state.order), kept => keep({ order: readOrder(withoutConsents(kept)) }));
  return state;
}
