import { ADDRESSES, ASKS, KINDS, LIMITS, MAX_ITEMS, MAX_PARCELS, postalCode, ROLES, ROUTES } from './rules';

// What the check's form holds, and the message it writes. `key`: a row's identity while rows are added and removed.
let last = 0;
const key = () => {
  last += 1;
  return `row-${last}`;
};
export const emptyItem = () => ({ key: key(), kind: '', name: '' });
export const emptyParcel = () => ({ key: key(), kg: '', l: '', w: '', h: '', items: [emptyItem()] });
export const emptyForm = () => ({ route: '', role: '', zip: '', address: '', ready: '', need: '', origin: '', after: false, parcels: [emptyParcel()] });

/** Who HMV answers. */
export const emptyPerson = () => ({ ask: 'advice', name: '', email: '', phone: '', app: '', consent: false, messaging: false });
export const APPS = { zalo: 'Zalo', whatsapp: 'WhatsApp' };

const text = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
const choice = (value, known) => (known.includes(value) ? value : '');

/** The form carried over from the other language: only what this form knows, whatever the storage held. */
export function fromHandoff(saved) {
  const parcels = (Array.isArray(saved?.parcels) ? saved.parcels : []).slice(0, MAX_PARCELS).map(parcel => ({
    ...emptyParcel(),
    kg: text(parcel?.kg, 8), l: text(parcel?.l, 8), w: text(parcel?.w, 8), h: text(parcel?.h, 8),
    items: (Array.isArray(parcel?.items) ? parcel.items : []).slice(0, MAX_ITEMS).map(item => ({ ...emptyItem(), kind: choice(item?.kind, KINDS), name: text(item?.name, LIMITS.item) })),
  })).filter(parcel => parcel.items.length);
  return {
    route: choice(saved?.route, ROUTES), role: choice(saved?.role, ROLES), address: choice(saved?.address, ADDRESSES),
    zip: text(saved?.zip, 10), ready: text(saved?.ready, 10), need: text(saved?.need, 10), origin: text(saved?.origin, LIMITS.origin),
    after: false,
    parcels: parcels.length ? parcels : [emptyParcel()],
  };
}

/** Who to answer, carried over with the parcel; never the consents, which are given to the words on the screen. */
export const personFromHandoff = saved => ({
  ...emptyPerson(), ask: choice(saved?.ask, ASKS) || 'advice', name: text(saved?.name, 100), email: text(saved?.email, 254), phone: text(saved?.phone, 40), app: choice(saved?.app, Object.keys(APPS)),
});

const shownDay = day => day.split('-').reverse().join('/');

/** The inquiry as a message the visitor copies. `offer`: what they agreed to where it is not what they came for (rules.js), when they did. */
export function draftText(form, separated, offer, c, lang) {
  const d = c.draft;
  const lines = [d.hello, d[form.role](d.places[form.route]), `${d.post}: ${postalCode(form.route, form.zip)}`, `${d.origin}: ${form.origin.trim()}`];
  for (const [i, parcel] of form.parcels.entries()) {
    const size = [parcel.kg && `${parcel.kg} kg`, parcel.l && `${parcel.l} × ${parcel.w} × ${parcel.h} cm`].filter(Boolean).join(', ');
    const title = `${c.check.parcel} ${i + 1}`;
    lines.push(size ? `${title} (${size}):` : `${title}:`, ...parcel.items.map(item => `- ${item.name.trim()} (${c.check.kinds[item.kind]})`));
  }
  if (separated.length) lines.push(`${c.check.separated}: ${separated.join('; ')}`);
  if (form.ready) lines.push(`${c.check.ready}: ${lang === 'vi' ? shownDay(form.ready) : form.ready}`);
  if (form.need) lines.push(`${c.check.need}: ${lang === 'vi' ? shownDay(form.need) : form.need}`);
  if (form.address === 'unsure') lines.push(d.unsure);
  if (form.after && offer) lines.push(d.agreed[offer]);
  return [...lines, d.ask].join('\n');
}
