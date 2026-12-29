import { ADDRESSES, KINDS, LIMITS, MAX_ITEMS, MAX_PARCELS, ROLES, ROUTES } from './rules';

// What the check's form holds, and the message it writes. `key`: a row's identity while rows are added and removed.
let last = 0;
const key = () => {
  last += 1;
  return `row-${last}`;
};
export const emptyItem = () => ({ key: key(), kind: '', name: '' });
export const emptyParcel = () => ({ key: key(), kg: '', l: '', w: '', h: '', items: [emptyItem()] });
export const emptyForm = () => ({ route: '', role: '', zip: '', address: '', ready: '', need: '', origin: '', after: false, parcels: [emptyParcel()] });

/** Who HMV answers: typed on this page only, never carried to the other language. */
export const emptyPerson = () => ({ name: '', email: '', phone: '', app: '', consent: false, messaging: false });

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

const shownDay = day => day.split('-').reverse().join('/');

/** The inquiry as a message the visitor copies. `form.zip`: the postal code as the country writes it. */
export function draftText(form, separated, c, lang) {
  const d = c.draft;
  const lines = [d.hello, d[form.role](d.places[form.route]), `${d.post}: ${form.zip}`, `${d.origin}: ${form.origin.trim()}`];
  for (const [i, parcel] of form.parcels.entries()) {
    const size = [parcel.kg && `${parcel.kg} kg`, parcel.l && `${parcel.l} × ${parcel.w} × ${parcel.h} cm`].filter(Boolean).join(', ');
    const title = `${c.check.parcel} ${i + 1}`;
    lines.push(size ? `${title} (${size}):` : `${title}:`, ...parcel.items.map(item => `- ${item.name.trim()} (${c.check.kinds[item.kind]})`));
  }
  if (separated.length) lines.push(`${c.check.separated}: ${separated.join('; ')}`);
  if (form.ready) lines.push(`${c.check.ready}: ${lang === 'vi' ? shownDay(form.ready) : form.ready}`);
  if (form.need) lines.push(`${c.check.need}: ${lang === 'vi' ? shownDay(form.need) : form.need}`);
  if (form.address === 'unsure') lines.push(d.unsure);
  if (form.after) lines.push(d.after);
  return [...lines, d.ask].join('\n');
}
