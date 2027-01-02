// The registration of a parcel (POST /api/parcel-registration): who registers it, who sends, who receives and who pays, the addresses its
// direction needs, and what was agreed to. Shared by the page and the server; the price is never in it: the server makes its own
// (next/parcels/service.js) and compares the total the customer saw.
import { OTHER, destinationName } from '@/data/logistics/destinations';
import { localityLine } from '@/data/logistics/localities';
import { checkPerson } from '@/features/gift-parcels/contract';
import { errorList } from '@/features/trade-desk/validation';
import { hasOwn, own } from '@/lib/own';
import { MAX_ITEMS, asksRoute, writesCity } from './rules';

export const PARCEL_SERVICE = { id: 'parcel-registration', name: 'International Parcels' };
/** The words the customer agreed to on this form (data/logistics/parcels.js): a draft, until HMV approves them and the privacy notice says the same. */
export const PARCEL_CONSENT = 'parcels-draft-2027-01-02';
/** Where the registration began, by the word of the link that led to the page (`?from=`), as HMV's records name it: never the direction of a parcel. */
export const ENTRIES = { home: 'home_event', home_destination: 'home_event_destination', home_family: 'home_event_family', home_hero: 'home_hero_parcels', logistics: 'logistics_parcels', menu: 'menu_parcels', gifts: 'gifts_parcels', status: 'status_parcels', contact: 'contact_parcels' };

/** Who the person who registers is in this order. `other`: neither sends nor receives, they arrange it for the two. */
export const ROLES = ['sender', 'recipient', 'other'];
export const PAYERS = ['registrant', 'sender', 'recipient'];
export const CHANNELS = ['phone', 'zalo', 'whatsapp', 'email'];
/** The value of the goods is declared in the money of either end: that of the place the parcel leaves from comes first, and stands until another is chosen. */
const MONEY = { US: 'USD', GB: 'GBP', AU: 'AUD', CA: 'CAD', KR: 'KRW', JP: 'JPY', SG: 'SGD', DE: 'EUR', FR: 'EUR' };
export const currenciesOf = ({ way, country }) => [...new Set([way === 'out' && 'VND', MONEY[country], 'USD', 'EUR', 'VND'].filter(Boolean))];

export const EMPTY_ORDER = {
  role: '', name: '', phone: '', channel: 'phone', email: '', senderName: '', senderPhone: '', recipientName: '', recipientPhone: '',
  pickupStreet: '', pickupWard: '', street: '', town: '', payer: 'registrant', amounts: [], currency: '', origin: '', madeIn: '', note: '',
  agree: false, people: false, goods: false, messaging: false, reminders: false,
};
/** Where the goods were made: all of them where the parcel leaves from, or some elsewhere (`madeIn` says which). Customs asks for it, and the tax may hang on it. */
export const ORIGINS = ['here', 'mixed'];
/** What is ticked: asked again each time, never carried to another page. */
export const CONSENTS = ['agree', 'people', 'goods', 'messaging', 'reminders'];
export const ORDER_LIMITS = { name: 100, phone: 40, email: 254, senderName: 100, senderPhone: 40, recipientName: 100, recipientPhone: 40, pickupStreet: 160, pickupWard: 80, street: 160, town: 80, madeIn: 200, note: 300 };
/** The longest value of one line of goods. */
export const MOST_DIGITS = 16;

/** What customs is told of the goods, until the customer has said it: for another country or other goods it is asked again. */
export const UNDECLARED = { amounts: [], currency: '', origin: '', madeIn: '' };

const OPPOSITE = { sender: 'recipient', recipient: 'sender' };
/**
 * The order of a parcel that goes the other way (`way`). Nobody has moved: who sent it receives it now, and the address in Vietnam is where it arrives,
 * no longer where it is collected, or the reverse. The address abroad, the values, in the money of the other end, and where the goods were made are asked again.
 */
export const orderTurned = (order, way) => ({
  ...order,
  role: OPPOSITE[order.role] ?? order.role, payer: OPPOSITE[order.payer] ?? order.payer,
  senderName: order.recipientName, senderPhone: order.recipientPhone, recipientName: order.senderName, recipientPhone: order.senderPhone,
  ...(way === 'in' ? { street: order.pickupStreet, town: order.pickupWard, pickupStreet: '', pickupWard: '' } : { pickupStreet: order.street, pickupWard: order.town, street: '', town: '' }),
  ...UNDECLARED,
});

const text = value => (typeof value === 'string' ? value.trim() : '');
/** What a field may hold, by the type of its empty value: a tick, a text, or the values line by line. */
const READ = { boolean: value => value === true, string: text, object: value => (Array.isArray(value) ? value.slice(0, MAX_ITEMS).map(text) : []) };
/** An order from anywhere, like rules.js readParcel: the fields of this form, and nothing else. */
export function readOrder(input) {
  const body = input && typeof input === 'object' ? input : {};
  return Object.fromEntries(Object.entries(EMPTY_ORDER).map(([field, empty]) => [field, READ[typeof empty](body[field])]));
}
/** The name of the value of line `i`, as the form, its errors and the server's answer call it. */
export const amountField = i => `amount${i}`;
/** Whether a name is one of this form's fields. */
export const isOrderField = name => hasOwn(EMPTY_ORDER, name) || /^amount\d$/.test(name);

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

/** What the whole parcel is declared for, in the order's currency; NaN until every line has its value. */
export const declaredOf = ({ items }, { amounts }) => items.reduce((total, _, i) => total + amountOf(amounts[i]), 0);

/** The form's own names for what the shared contact rules find. */
const CONTACT = { 'contact.name': 'name', 'contact.phone': 'phone', 'contact.reach': 'phone', 'contact.email': 'email', 'contact.messaging': 'phone', 'consent.contact': 'agree', 'consent.messaging': 'messaging' };
/**
 * The one who registers, by the rules of every other form of the site (gift-parcels/contract.js checkPerson): the contact, with the way they asked to be
 * reached, and its errors. A call needs no account and no leave of its own, so those rules have no word for it: it is added here.
 */
function contactOf({ name, phone, channel, email, agree, messaging }) {
  const isApp = channel === 'zalo' || channel === 'whatsapp';
  const check = errorList();
  const asked = { name, phone, ...(channel === 'email' && { email }), ...(channel !== 'phone' && { preference: channel }), ...(isApp && { messaging: phone }) };
  const contact = { ...checkPerson({ contact: asked, consent: { contact: agree, messaging } }, check), preference: channel };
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
  for (const [i] of parcel.items.entries()) {
    const typed = order.amounts[i] ?? '';
    need(amountField(i), typed || firm ? typed.length <= MOST_DIGITS && amountOf(typed) >= (own(LEAST, order.currency) ?? 0) : true);
  }
  need('currency', currenciesOf(parcel).includes(order.currency));
  need('origin', order.origin || firm ? ORIGINS.includes(order.origin) : true);
  need('madeIn', order.origin !== 'mixed' || order.madeIn.length >= 2);
  for (const [field, limit] of Object.entries(ORDER_LIMITS)) need(field, order[field].length <= limit);
  need('people', order.people || !namesOthers(order, parcel, addOns, firm));
  need('goods', order.goods || !firm);
  return errors;
}
/** Whether the order says anything of a person who is not the one who registers: their leave is asked for then, and only then. */
export const namesOthers = (order, parcel, addOns, firm) =>
  fieldsOf(order.role, parcel, addOns).some(field => /^(sender|recipient)/.test(field) && (firm || order[field] !== ''));

/**
 * `registered`: everything is there, and the customer hands the parcel over; `awaiting`: HMV prices it first; `route`: HMV has not confirmed that it can take
 * anything that way, and looks into it before it speaks of a price. The others follow HMV's own scale: `approval`, the
 * price has gone up and waits for the customer's yes; `confirmed`, the price is final; `declined`, the customer does not send it at that price.
 * Nothing later is known here.
 */
export const STATES = {
  registered: 'REGISTERED_AWAITING_HANDOVER', awaiting: 'AWAITING_HMV_PRICE', route: 'AWAITING_ROUTE_CHECK', approval: 'AWAITING_CUSTOMER_APPROVAL', confirmed: 'PRICE_CONFIRMED',
  declined: 'DECLINED_BY_CUSTOMER',
};
/**
 * What the customer sends with this parcel and this choice: a `registration`, a `quotation` HMV has to make, or a question about the `route`. Three
 * different things to promise, and to work on: the page's words and HMV's records take theirs from here alone. `asks`: rules.js orderOf.
 */
export function requestKind(quote, asks) {
  if (asksRoute(quote)) return 'route';
  return asks ? 'quotation' : 'registration';
}
/** The state each of them begins in. */
export const BEGINS = { registration: STATES.registered, quotation: STATES.awaiting, route: STATES.route };

/** What customs is told, line by line, or null while nothing of it is known: a request that HMV prices first may leave it for later. */
function declarationOf({ items }, { amounts, currency, origin, madeIn }) {
  if (!origin && !amounts.some(Boolean)) return null;
  const lines = items.map(({ name }, i) => ({ name, amount: amounts[i] ? amountOf(amounts[i]) : null }));
  return { currency, lines, origin, madeIn: origin === 'mixed' ? madeIn : '' };
}

/**
 * The transaction as it is stored, apart from the CRM: every field the order has, and none it does not. `value`: what the server validated, with its
 * own price (next/parcels/service.js). `campaign`: the one the site was in, which says nothing of when the parcel arrives. `price`: that price as the customer accepted it, line by line, with the fees it was told of: what every later
 * question about money is answered from, whatever the tariff has become.
 */
export function registrationOf(value, { reference, createdAt, recordType }) {
  const { parcel, choice, order } = value;
  const isNamed = namesOthers(order, parcel, choice.addOns, false);
  const { contact } = contactOf(order);
  return {
    reference, createdAt, recordType, state: value.state, locale: value.locale, viewKey: value.viewKey, campaign: value.campaign,
    parcel, choice, total: value.total, open: value.open, price: value.price, weight: value.weight, reasons: value.reasons,
    people: {
      registrant: { ...contact, role: order.role },
      ...Object.fromEntries(['sender', 'recipient'].filter(who => who !== order.role).map(who => [who, { name: order[`${who}Name`], phone: order[`${who}Phone`] }])),
      payer: order.payer === order.role ? 'registrant' : order.payer,
    },
    addresses: Object.fromEntries(fieldsOf(order.role, parcel, choice.addOns).filter(field => !/^(sender|recipient)/.test(field)).map(field => [field, order[field]])),
    declared: declarationOf(parcel, order),
    note: order.note,
    consent: {
      version: PARCEL_CONSENT, receivedAt: createdAt, processing: 'Yes', othersInformed: isNamed ? 'Yes' : 'Not asked', goodsDeclared: order.goods ? 'Yes' : 'Not asked',
      messagingContact: contact.messaging ? 'Yes' : 'Not provided', reminders: order.reminders ? 'Yes' : 'No',
    },
    source: { ...value.context, cta: value.entry },
  };
}

/** What the link to a registration shows to whoever holds it: never a name, a number, an address, the goods or a word the customer wrote. `weighed`: what HMV's scale changed. */
export const viewOf = ({ reference, createdAt, recordType, state, parcel: { way, country, vn, region }, choice, total, open, price, weighed = null }) => ({
  reference, createdAt, state, test: recordType === 'TEST', total, open, choice, fees: price.fees, weighed, parcel: { way, country, vn, region },
});

const KINDS_EN = {
  clothes: 'Clothing', paper: 'Cards and paper', personal: 'Personal effects', dry: 'Packaged dry food', animal: 'Contains meat, egg, dairy or bird’s nest', documents: 'Documents',
  cosmetics: 'Cosmetics', supplements: 'Food supplements', electronics: 'Electronics', other: 'Other, to be checked', excluded: 'Excluded',
};
const PURPOSE_EN = { gift: 'Gift, nobody pays for the goods', own: 'Own belongings', bought: 'Goods the recipient bought' };
/** The last part of the way costs more to a shop or a company than to a home, and nothing goes to a box. */
const ADDRESS_EN = { home: 'Home', business: 'Shop or company', unsure: 'To be confirmed' };
const SPEED_EN = { saving: 'A lower price', fast: 'A faster delivery' };
const placeLine = ({ country, place, region, city }) => [localityLine(country, region, 'en') || city, country === OTHER ? `${place} (written by the customer)` : destinationName(country, 'en')].filter(Boolean).join(', ');

const WAY_CODES = { out: 'OUTBOUND_FROM_VN', in: 'INBOUND_TO_VN' };
/** Who somebody is in HMV's records, and on which side: `VN_SENDER`, `OVERSEAS_RECIPIENT`… Nobody's side is known of who arranges it for the two. */
function roleCode(role, way) {
  if (role === 'other') return 'ORGANISER';
  return `${(role === 'sender') === (way === 'out') ? 'VN' : 'OVERSEAS'}_${role.toUpperCase()}`;
}

const HEADS = { registration: 'PARCEL REGISTRATION', quotation: 'PARCEL QUOTATION', route: 'PARCEL ROUTE INQUIRY' };
/** What the price stands on, where there is one: the version of the tariff, and the weight it was charged for. */
const shownOf = ({ total, price, weight }) => (total === null
  ? 'None: HMV prices it'
  : [`${total.toLocaleString('en-US')} VND`, price?.version && `tariff ${price.version}`, weight && `charged for ${weight.billed} kg`].filter(Boolean).join(', '));
/** The services asked for; one without a price is a quotation HMV still owes. */
const servicesOf = ({ choice, open }) => choice.addOns.map(id => (open.includes(id) ? `${id} (HMV to price)` : id)).join(', ');

/**
 * The registration as the CRM would take it: one row of the logistics sheet and one message of its channel (next/inquiry/sheets.js, telegram.js),
 * in the shape of the site's other shipment records. Prepared and tested, not connected: nothing is sent to either. It holds all that whoever answers
 * the customer needs, their own words included. The key of its link, the other people, the street addresses and what customs is told stay with the
 * transaction: nobody works on those in the sheet (docs/inbound/PARCEL_JOURNEY.md, "Where each answer goes").
 */
export function leadOf(registration) {
  const { reference, createdAt, recordType, state, locale, campaign, parcel, choice, people, reasons, source, consent, note } = registration;
  const request = Object.keys(BEGINS).find(kind => BEGINS[kind] === state) ?? 'registration';
  const [from, to] = parcel.way === 'out' ? ['VN', parcel.country] : [parcel.country, 'VN'];
  const ends = [[localityLine('VN', parcel.vn, 'en'), 'Vietnam'].join(', '), [placeLine(parcel), parcel.zip].filter(Boolean).join(', ')];
  const [origin, destination] = parcel.way === 'out' ? ends : ends.toReversed();
  const size = [parcel.kg && `${parcel.kg} kg`, parcel.l && `${parcel.l} × ${parcel.w} × ${parcel.h} cm`].filter(Boolean).join(', ');
  return {
    reference, createdAt, recordType, locale,
    kind: 'logistics',
    product: { ...PARCEL_SERVICE },
    service: { ...PARCEL_SERVICE, request },
    origin, destination,
    volume: size || 'size to follow',
    application: '', transport: '',
    requirements: [
      { key: 'purpose', label: 'Purpose', value: PURPOSE_EN[parcel.purpose] },
      { key: 'cargo', label: 'Parcel', value: parcel.items.map(({ name, kind, qty }) => `${qty} × ${name} (${hasOwn(KINDS_EN, kind) ? KINDS_EN[kind] : ''})`).join('; ') },
      { key: 'address', label: 'Delivered to', value: ADDRESS_EN[parcel.address] },
      { key: 'package', label: 'Package', value: choice.pkg },
      { key: 'speed', label: 'Matters more', value: SPEED_EN[choice.speed] },
      { key: 'services', label: 'Added services', value: servicesOf(registration) },
      { key: 'total', label: 'Total shown', value: shownOf(registration) },
      { key: 'review', label: 'Review', value: reasons.join(', ') },
      { key: 'payer', label: 'Pays', value: people.payer },
    ].filter(({ value }) => value),
    notes: [
      HEADS[request], state, `${from} → ${to}`, `registered by the ${people.registrant.role === 'other' ? 'organiser' : people.registrant.role}`,
      // Their own words come last, after all that is HMV's: the message is cut from its end.
      note && `The customer writes: ${note}`,
    ].filter(Boolean).join(' · '),
    contact: (({ role: _role, ...contact }) => contact)(people.registrant),
    // For HMV's reports (sheets.js): the two ends of the way, each by its own code, and the country HMV does this business with, whichever end it is.
    facts: {
      direction: WAY_CODES[parcel.way], origin: from, destination: to, market: parcel.country, campaign,
      role: roleCode(people.registrant.role, parcel.way), payer: roleCode(people.payer === 'registrant' ? people.registrant.role : people.payer, parcel.way),
    },
    source,
    consent: { inquiryProcessing: consent.processing, messagingContact: consent.messagingContact, reminders: consent.reminders, processingReceivedAt: consent.receivedAt, version: consent.version },
  };
}
