// The registration of a parcel (POST /api/parcel-registration): who registers it, who sends, who receives and who pays, the addresses its
// direction needs, and what was agreed to. Shared by the page and the server; the price is never in it: the server makes its own
// (next/parcels/service.js) and compares the total the customer saw.
import { OTHER, destinationName } from '@/data/logistics/destinations';
import { localityLine } from '@/data/logistics/localities';
import { checkPerson } from '@/features/gift-parcels/contract';
import { errorList } from '@/features/trade-desk/validation';
import { hasOwn, own } from '@/lib/own';
import { writesCity } from './rules';

export const PARCEL_SERVICE = { id: 'parcel-registration', name: 'International Parcels' };
/** The words the customer agreed to on this form (data/logistics/parcels.js): a draft, until HMV approves them and the privacy notice says the same. */
export const PARCEL_CONSENT = 'parcels-draft-2027-01-01';
/** Where the registration began, by the word of the link that led to the page (`?from=`), as HMV's records name it: never the direction of a parcel. */
export const ENTRIES = { home: 'home_event', home_destination: 'home_event_destination', home_family: 'home_event_family', logistics: 'logistics_parcels', menu: 'menu_parcels', gifts: 'gifts_parcels' };

/** Who the person who registers is in this order. `other`: neither sends nor receives, they arrange it for the two. */
export const ROLES = ['sender', 'recipient', 'other'];
export const PAYERS = ['registrant', 'sender', 'recipient'];
export const CHANNELS = ['phone', 'zalo', 'whatsapp', 'email'];
/** The value of the goods is declared in the money of either end: that of the place the parcel leaves from comes first, and stands until another is chosen. */
const MONEY = { US: 'USD', GB: 'GBP', AU: 'AUD', CA: 'CAD', KR: 'KRW', JP: 'JPY', SG: 'SGD', DE: 'EUR', FR: 'EUR' };
export const currenciesOf = ({ way, country }) => [...new Set([way === 'out' && 'VND', MONEY[country], 'USD', 'EUR', 'VND'].filter(Boolean))];

export const EMPTY_ORDER = {
  role: '', name: '', phone: '', channel: 'phone', email: '', senderName: '', senderPhone: '', recipientName: '', recipientPhone: '',
  pickupStreet: '', pickupWard: '', street: '', town: '', payer: 'registrant', amount: '', currency: '', note: '',
  agree: false, people: false, goods: false, messaging: false, reminders: false,
};
/** What is ticked: asked again each time, never carried to another page. */
export const CONSENTS = ['agree', 'people', 'goods', 'messaging', 'reminders'];
export const ORDER_LIMITS = { name: 100, phone: 40, email: 254, senderName: 100, senderPhone: 40, recipientName: 100, recipientPhone: 40, pickupStreet: 160, pickupWard: 80, street: 160, town: 80, amount: 16, note: 300 };

const OPPOSITE = { sender: 'recipient', recipient: 'sender' };
/**
 * The order of a parcel that goes the other way (`way`). Nobody has moved: who sent it receives it now, and the address in Vietnam is where it arrives,
 * no longer where it is collected, or the reverse. The address abroad and the value, in the money of the other end, are asked again.
 */
export const orderTurned = (order, way) => ({
  ...order,
  role: OPPOSITE[order.role] ?? order.role, payer: OPPOSITE[order.payer] ?? order.payer,
  senderName: order.recipientName, senderPhone: order.recipientPhone, recipientName: order.senderName, recipientPhone: order.senderPhone,
  ...(way === 'in' ? { street: order.pickupStreet, town: order.pickupWard, pickupStreet: '', pickupWard: '' } : { pickupStreet: order.street, pickupWard: order.town, street: '', town: '' }),
  amount: '', currency: '',
});

const text = value => (typeof value === 'string' ? value.trim() : '');
/** An order from anywhere, like rules.js readParcel: texts and ticks, nothing else. */
export function readOrder(input) {
  const body = input && typeof input === 'object' ? input : {};
  return Object.fromEntries(Object.entries(EMPTY_ORDER).map(([field, empty]) => [field, typeof empty === 'boolean' ? body[field] === true : text(body[field])]));
}

/**
 * The people and the addresses this order asks for, in the order of the form: only who is not the one who registers, and where HMV collects only
 * when it does. `town`: the city abroad, unless the parcel has it already, or the ward in Vietnam.
 */
export const fieldsOf = (role, parcel, addOns) => [
  ...(role === 'recipient' || role === 'other' ? ['senderName', 'senderPhone'] : []),
  ...(parcel.way === 'out' && addOns.includes('pickup') ? ['pickupStreet', 'pickupWard'] : []),
  ...(role === 'sender' || role === 'other' ? ['recipientName', 'recipientPhone'] : []),
  'street',
  ...(parcel.way === 'out' && (writesCity(parcel.country) || parcel.country === 'SG') ? [] : ['town']),
];
const isPhone = value => /^[+\d()\s.-]*$/.test(value) && value.replaceAll(/\D/g, '').length >= 7;
const isGiven = (field, value) => (field.endsWith('Phone') ? isPhone(value) : value.length >= 2);

/** A sum of money as people write it: "1.500.000", "1,500,000", "50", "49.90"; NaN for anything else, and for nothing at all. */
export function amountOf(value) {
  const typed = text(value).replaceAll(/\s/g, '');
  if (/^\d{1,3}([.,]\d{3})+$/.test(typed)) return Number(typed.replaceAll(/[.,]/g, ''));
  const number = /^\d+([.,]\d{1,2})?$/.test(typed) ? Number(typed.replace(',', '.')) : Number.NaN;
  return number > 0 ? number : Number.NaN;
}

/** A value below this is a slip, in the moneys with large figures: dollars with the currency left at đồng, or "1.500" for a million and a half. */
const LEAST = { VND: 10_000, KRW: 1_000, JPY: 100 };

/** The form's own names for what the shared contact rules find. */
const CONTACT = { 'contact.name': 'name', 'contact.phone': 'phone', 'contact.reach': 'phone', 'contact.email': 'email', 'contact.messaging': 'phone', 'consent.contact': 'agree', 'consent.messaging': 'messaging' };
/** The one who registers, by the rules of every other form of the site (gift-parcels/contract.js checkPerson): the contact, and its errors. */
function contactOf({ name, phone, channel, email, agree, messaging }) {
  const isApp = channel === 'zalo' || channel === 'whatsapp';
  const check = errorList();
  const contact = checkPerson({ contact: { name, phone, ...(channel === 'email' && { email }), ...(isApp && { preference: channel, messaging: phone }) }, consent: { contact: agree, messaging } }, check);
  const errors = Object.fromEntries(check.errors.map(code => [CONTACT[code] ?? code, CONTACT[code] ?? code]));
  // The courier calls, whatever the customer prefers to be written on.
  if (!isPhone(phone)) errors.phone = 'phone';
  if (channel === 'email' && !email) errors.email = 'email';
  return { contact, errors };
}

/**
 * What is wrong with an order, as `{ field: code }`. `firm`: it needs no answer of HMV's, so everything the parcel travels with has to be there; one
 * that HMV prices first may leave out the addresses and the other people, and what it does give is checked all the same.
 * @param {typeof EMPTY_ORDER} order @param {{ parcel: object, addOns: string[], firm: boolean }} at @returns {Record<string, string>}
 */
export function orderErrors(order, { parcel, addOns, firm }) {
  const { errors } = contactOf(order);
  const need = (field, ok) => { if (!ok) errors[field] ??= field; };
  need('role', ROLES.includes(order.role));
  need('channel', CHANNELS.includes(order.channel));
  for (const field of fieldsOf(order.role, parcel, addOns)) need(field, order[field] || firm ? isGiven(field, order[field]) : true);
  need('payer', PAYERS.includes(order.payer));
  need('amount', order.amount || firm ? amountOf(order.amount) >= (own(LEAST, order.currency) ?? 0) : true);
  need('currency', currenciesOf(parcel).includes(order.currency));
  for (const [field, limit] of Object.entries(ORDER_LIMITS)) need(field, order[field].length <= limit);
  need('people', order.people || !namesOthers(order, parcel, addOns, firm));
  need('goods', order.goods || !firm);
  return errors;
}
/** Whether the order says anything of a person who is not the one who registers: their leave is asked for then, and only then. */
export const namesOthers = (order, parcel, addOns, firm) =>
  fieldsOf(order.role, parcel, addOns).some(field => /^(sender|recipient)/.test(field) && (firm || order[field] !== ''));

/** `registered`: everything is there, and the customer hands the parcel over; `awaiting`: HMV prices it first. Nothing later is known here. */
export const STATES = { registered: 'REGISTERED_AWAITING_HANDOVER', awaiting: 'AWAITING_HMV_PRICE' };

/**
 * The transaction as it is stored, apart from the CRM: every field the order has, and none it does not. `value`: what the server validated, with its
 * own price (next/parcels/service.js).
 */
export function registrationOf(value, { reference, createdAt, recordType }) {
  const { parcel, choice, order } = value;
  const isNamed = namesOthers(order, parcel, choice.addOns, false);
  const { contact } = contactOf(order);
  return {
    reference, createdAt, recordType, state: value.state, locale: value.locale, viewKey: value.viewKey,
    parcel, choice, total: value.total, open: value.open, priceVersion: value.version, weight: value.weight, reasons: value.reasons,
    people: {
      registrant: { ...contact, role: order.role },
      ...Object.fromEntries(['sender', 'recipient'].filter(who => who !== order.role).map(who => [who, { name: order[`${who}Name`], phone: order[`${who}Phone`] }])),
      payer: order.payer === order.role ? 'registrant' : order.payer,
    },
    addresses: Object.fromEntries(fieldsOf(order.role, parcel, choice.addOns).filter(field => !/^(sender|recipient)/.test(field)).map(field => [field, order[field]])),
    declared: order.amount ? { amount: amountOf(order.amount), currency: order.currency } : null,
    note: order.note,
    consent: {
      version: PARCEL_CONSENT, receivedAt: createdAt, processing: 'Yes', othersInformed: isNamed ? 'Yes' : 'Not asked', goodsDeclared: order.goods ? 'Yes' : 'Not asked',
      messagingContact: contact.preference ? 'Yes' : 'Not provided', reminders: order.reminders ? 'Yes' : 'No',
    },
    source: { ...value.context, cta: value.entry },
  };
}

/** What the link to a registration shows to whoever holds it: never a name, a number, an address or a word the customer wrote. */
export const viewOf = ({ reference, createdAt, recordType, state, parcel, choice, total, open, weight }) => ({
  reference, createdAt, state, test: recordType === 'TEST', total, open, choice, weight,
  parcel: { way: parcel.way, country: parcel.country, vn: parcel.vn, region: parcel.region, kinds: [...new Set(parcel.items.map(({ kind }) => kind))] },
});

const KINDS_EN = {
  clothes: 'Clothing', paper: 'Cards and paper', personal: 'Personal effects', dry: 'Packaged dry food', animal: 'Contains meat, egg, dairy or bird’s nest', documents: 'Documents',
  cosmetics: 'Cosmetics', supplements: 'Food supplements', electronics: 'Electronics', other: 'Other, to be checked', excluded: 'Excluded',
};
const placeLine = ({ country, place, region, city }) => [localityLine(country, region, 'en') || city, country === OTHER ? `${place} (written by the customer)` : destinationName(country, 'en')].filter(Boolean).join(', ');

/**
 * The registration as the CRM would take it: one row of the logistics sheet and one message of its channel (next/inquiry/sheets.js, telegram.js),
 * in the shape of the site's other shipment records. Prepared and tested, not connected: nothing is sent to either. The other people, the
 * addresses and the declared value stay with the transaction; the sheet has the one who registered and what Logistics works by.
 */
export function leadOf(registration) {
  const { reference, createdAt, recordType, state, locale, parcel, choice, total, people, reasons, source, consent } = registration;
  const firm = state === STATES.registered;
  const [from, to] = parcel.way === 'out' ? ['VN', parcel.country] : [parcel.country, 'VN'];
  const ends = [[localityLine('VN', parcel.vn, 'en'), 'Vietnam'].join(', '), [placeLine(parcel), parcel.zip].filter(Boolean).join(', ')];
  const [origin, destination] = parcel.way === 'out' ? ends : ends.toReversed();
  const size = [parcel.kg && `${parcel.kg} kg`, parcel.l && `${parcel.l} × ${parcel.w} × ${parcel.h} cm`].filter(Boolean).join(', ');
  return {
    reference, createdAt, recordType, locale,
    kind: 'logistics',
    product: { ...PARCEL_SERVICE },
    service: { ...PARCEL_SERVICE, request: firm ? 'registration' : 'quotation' },
    origin, destination,
    volume: size || 'size to follow',
    application: '', transport: '',
    requirements: [
      { key: 'cargo', label: 'Parcel', value: parcel.items.map(({ name, kind, qty }) => `${qty} × ${name} (${hasOwn(KINDS_EN, kind) ? KINDS_EN[kind] : ''})`).join('; ') },
      { key: 'package', label: 'Package', value: choice.pkg || (choice.speed && `Prefers: ${choice.speed}`) },
      { key: 'services', label: 'Added services', value: choice.addOns.join(', ') },
      { key: 'total', label: 'Total shown', value: total === null ? 'None: HMV prices it' : `${total.toLocaleString('en-US')} VND` },
      { key: 'review', label: 'Review', value: reasons.join(', ') },
      { key: 'payer', label: 'Pays', value: people.payer },
    ].filter(({ value }) => value),
    notes: [firm ? 'PARCEL REGISTRATION' : 'PARCEL QUOTATION', state, `${from} → ${to}`, `registered by the ${people.registrant.role === 'other' ? 'organiser' : people.registrant.role}`].join(' · '),
    contact: (({ role: _role, ...contact }) => contact)(people.registrant),
    facts: { destination: parcel.country, role: people.registrant.role.toUpperCase(), campaign: '' },
    source,
    consent: { inquiryProcessing: consent.processing, messagingContact: consent.messagingContact, processingReceivedAt: consent.receivedAt, version: consent.version },
  };
}
