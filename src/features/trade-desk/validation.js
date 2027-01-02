// Validation of an inquiry (POST /api/inquiry): authoritative on the server, shared with the Trade Desk for early
// feedback. Only fields and values the rules allow survive; strings are trimmed; unknown keys are dropped. What the
// buyer types has one length limit, the same in the field (maxLength), here and in the CMS contract: over it is an
// error for that field, never a silently shortened value. The contact, visit-context and key rules are shared with the
// route assessment (features/route-assessment/validation.js).
import { hasOwn, own } from '@/lib/own';
import { consentVersionOf } from '@/features/inquiries/consentText';
import { checkMessaging } from '@/features/inquiries/messaging';
import { APPLICATIONS, SOURCING_CATEGORIES, TRANSPORT, VOLUME_UNITS, originsFor, productById, requirementsFor, unitAllowed } from './rules';
import { isQuantityText } from './quantity';

/** Character limits of the buyer's text fields (DeskSteps and TradeDesk use them as maxLength). */
export const LIMITS = {
  'sourcing.description': 300,
  destination: 120,
  'volume.amount': 20,
  requirement: 200,
  notes: 2000,
  'contact.company': 150,
  'contact.email': 254,
  'contact.name': 100,
  'contact.phone': 40,
};

const str = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '');
const text = value => (typeof value === 'string' ? value.trim() : '');
const PHONE = /^[+\d()\s.-]*$/;
/** An idempotency key: the Trade Desk's per-inquiry UUID, or another 8–64 character key of letters, digits and dashes. */
export const KEY = /^[A-Za-z0-9-]{8,64}$/;

/** A volume amount the inquiry accepts (2, 5000, 2,000), within its limit: the Trade Desk checks an answer with it. */
export const isAmount = value => {
  const v = text(value);
  return v.length <= LIMITS['volume.amount'] && isQuantityText(v);
};

/** A same-site path (no query or fragment, which can carry personal data); '' otherwise. */
const path = value => {
  const p = str(value, 300).split(/[?#]/)[0];
  return p.startsWith('/') && !p.startsWith('//') ? p : '';
};
/** The origin of an http(s) referrer, never its path or query; '' otherwise. */
const origin = value => {
  try {
    const url = new URL(str(value, 500));
    // No real host is longer (DNS: 253 characters); a non-ASCII one grows when it is encoded, and would push a Telegram message over its limit.
    return /^https?:$/.test(url.protocol) && url.origin.length <= 270 ? url.origin : '';
  } catch {
    return '';
  }
};

/** No dot at the start or end and no two in a row: every dot-separated part is non-empty. */
const dotsInside = part => !part.startsWith('.') && !part.endsWith('.') && !part.includes('..');

/**
 * The shape of an email address, checked without a backtracking pattern: exactly one @ after a local part, no
 * whitespace, dots only inside the local part and the domain, and a domain with a dot ending in a top-level part of
 * 2+ characters. The CMS checks the address fully (class-validator isEmail); this refuses what a buyer mistypes, never
 * more than the CMS does for an ordinary address.
 */
function isEmailShape(value) {
  const at = value.indexOf('@');
  if (at < 1 || at !== value.lastIndexOf('@') || /\s/.test(value)) return false;
  const local = value.slice(0, at);
  const domain = value.slice(at + 1);
  const lastDot = domain.lastIndexOf('.');
  return dotsInside(local) && dotsInside(domain) && lastDot > 0 && domain.length - lastDot > 2;
}

/** The fields with an error, in the order they are checked. `typed` reads buyer text against its length limit. */
export function errorList() {
  const errors = [];
  const fail = field => errors.push(field);
  /** Trimmed buyer text; longer than its limit is an error for `field`, never a silently shortened value. */
  const typed = (field, value, max = LIMITS[field]) => {
    const v = text(value);
    if (v.length > max) fail(field);
    return v;
  };
  return { errors, fail, typed };
}

/**
 * The origin the buyer gave: '' when none (the Trade Desk does not ask it, so none is ever assumed); otherwise one the
 * product is offered from, or an error. Without a known product there is nothing to check it against (that is the
 * product's error).
 */
function checkOrigin(value, product, { fail }) {
  const origin = typeof value === 'string' ? value.trim() : (value ?? '');
  if (origin === '' || !product) return '';
  if (!originsFor(product).includes(origin)) fail('origin');
  return origin;
}

const given = value => value !== undefined && value !== null && value !== '';

/**
 * The volume: an amount and a unit `allowed` accepts. The values of a request are of the type the contract says, else they
 * are errors (a number is not an amount, a list or an object is not a unit): never coerced into a name, never dropped, never
 * read as another value. A unit that is given must be allowed: anything else is an error, never read as containers ("5 kg"
 * must not become "5 containers"). No unit at all is the default, for a client that omits it.
 */
function checkVolume(volume, allowed, { fail, typed }) {
  const { amount: rawAmount, unit } = volume ?? {};
  const amount = typed('volume.amount', rawAmount);
  if ((amount && !isQuantityText(amount)) || (rawAmount != null && typeof rawAmount !== 'string')) fail('volume.amount');
  const usable = given(unit) && allowed(unit);
  if (given(unit) && !usable) fail('volume.unit');
  return { amount, unit: usable ? unit : 'containers' };
}

/** The product and its supply plan. Every inquiry is for one product. */
function checkPlan(body, check) {
  const { fail, typed } = check;
  const product = productById(body.product) ? body.product : null;
  if (!product) fail('product');
  const origin = checkOrigin(body.origin, product, check);
  const destination = typed('destination', body.destination);
  const notes = typed('notes', body.notes);
  return {
    product,
    origin,
    destination,
    // A unit this product may carry.
    volume: checkVolume(body.volume, unit => unitAllowed(product, unit), check),
    application: hasOwn(own(APPLICATIONS, product), body.application) ? body.application : '',
    transport: hasOwn(TRANSPORT, body.transport) ? body.transport : '',
    notes,
  };
}

/** Shortest product description a sourcing request accepts: enough to name something ("tea"). */
export const MIN_DESCRIPTION = 3;

/** The two kinds of inquiry: a catalogue product, or a sourcing request for a product outside the catalogue. */
export const KINDS = ['catalog', 'non-catalog'];

/**
 * A sourcing request for a product outside the catalogue: the buyer's own description and a product group, the destination
 * (required: the commercial team cannot assess a request without it) and, optionally, a volume in any unit of the contract.
 * It names no catalogue product (a request that does is an error, never read as either kind), and it carries none of the
 * product-specific lists (origin, application, transport, requirements). HMV reviews it by hand: nothing here states
 * that it can be supplied.
 */
function checkSourcing(body, check) {
  const { fail, typed } = check;
  if (given(body.product)) fail('product');
  const sourcing = body.sourcing && typeof body.sourcing === 'object' ? body.sourcing : {};
  const description = typed('sourcing.description', sourcing.description);
  if (description.length < MIN_DESCRIPTION) fail('sourcing.description');
  const category = typeof sourcing.category === 'string' && hasOwn(SOURCING_CATEGORIES, sourcing.category) ? sourcing.category : '';
  if (!category) fail('sourcing.category');
  const destination = typed('destination', body.destination);
  if (!destination) fail('destination');
  const notes = typed('notes', body.notes);
  return {
    product: null,
    sourcing: { description, category },
    origin: '',
    destination,
    // Any unit of the contract.
    volume: checkVolume(body.volume, unit => hasOwn(VOLUME_UNITS, unit), check),
    application: '',
    transport: '',
    notes,
  };
}

/** The answered requirements of the product, in its order; a choice must be one of its options. */
function checkRequirements(body, product, { fail, typed }) {
  const given = body.requirements && typeof body.requirements === 'object' ? body.requirements : {};
  const requirements = {};
  for (const r of requirementsFor({ product })) {
    const value = typed(`requirements.${r.key}`, given[r.key], LIMITS.requirement);
    if (!value) continue;
    if (r.kind === 'choice' && !r.options.some(o => o.id === value)) fail(`requirements.${r.key}`);
    else requirements[r.key] = value;
  }
  return requirements;
}

/** The contact (email lower-cased), with the preferred channel when one is named, and the consent to be contacted. */
export function checkContact(body, { fail, typed }) {
  const contact = {
    company: typed('contact.company', body.contact?.company),
    email: typed('contact.email', body.contact?.email).toLowerCase(),
    name: typed('contact.name', body.contact?.name),
    phone: typed('contact.phone', body.contact?.phone),
  };
  if (contact.company.length < 2) fail('contact.company');
  if (!isEmailShape(contact.email)) fail('contact.email');
  if (!PHONE.test(contact.phone)) fail('contact.phone');
  const { value: messaging, errors } = checkMessaging(body.contact, body.consent);
  for (const field of errors) fail(field);
  if (body.consent?.contact !== true) fail('consent.contact');
  return { ...contact, ...messaging };
}

/**
 * The contact fields (and consent) these values would fail on, by the send's own rules: lets the Trade Desk drop the
 * error of a field the buyer has corrected without waiting for the next send.
 */
export function contactErrors(contact, consent) {
  const check = errorList();
  checkContact({ contact, consent: { contact: consent } }, check);
  return check.errors;
}

const UTM_LIMIT = 200;
/**
 * Whether an email address is anywhere in a tag: among other words or punctuation (`(a@b.com)`, `a@b.com,c@d.com|spring`), with its
 * `@` or dot still percent-encoded, in full-width characters, or split by spaces or invisible characters. `@handle` and `tea@2.50` are none.
 */
function holdsEmail(tag) {
  const plain = tag.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]+/gu, '').replace(/%(?:25)*40/gi, '@').replace(/%(?:25)*2e/gi, '.').replace(/\s+/g, ' ').replace(/ ?@ ?/g, '@');
  return /[^\s@]@[^\s@]*[^\s@.]\.\p{L}{2}/u.test(plain);
}

/**
 * A campaign tag as the campaign wrote it, in any script and with any punctuation (`tháng-12`, `春季|展会`, `50%_off`): control
 * characters become spaces, one longer than the limit is cut and ends in `…`. A tag holding an email address is refused
 * whole: that is a person (a mailing tool's mistake), not a campaign.
 */
function campaignTag(value) {
  if (typeof value !== 'string' || holdsEmail(value)) return '';
  const tag = value.replace(/\p{Cc}+/gu, ' ').trim().normalize('NFC');
  const letters = [...tag];
  return letters.length > UTM_LIMIT ? `${letters.slice(0, UTM_LIMIT).join('')}…` : tag;
}

/** Where the visit came from: same-site paths, the referrer's origin and the campaign tags, nothing more. */
export function sourceContext(context) {
  const utm = Object.fromEntries(['source', 'medium', 'campaign'].map(k => [k, campaignTag(context?.utm?.[k])]));
  // The advert of the campaign (utm_content), only when the link names one: a record without it is the one it always was.
  const content = campaignTag(context?.utm?.content);
  if (content) utm.content = content;
  return { page: path(context?.page), landingPage: path(context?.landingPage), referrer: origin(context?.referrer), utm };
}

/**
 * @param {any} input the request body
 * @returns {{ ok: true, value: object, spam: boolean } | { ok: false, errors: string[] }}
 */
export function validateInquiry(input) {
  const body = input && typeof input === 'object' ? input : {};
  const check = errorList();
  // A request without `kind` is a catalogue inquiry (the Trade Desk and the Quick RFQ before sourcing requests existed).
  const kind = body.kind === undefined || body.kind === null ? 'catalog' : body.kind;
  if (!KINDS.includes(kind)) check.fail('kind');
  // The checks run in this order, which is the order of the errors: plan, requirements, contact, then the key.
  const { notes, ...plan } = kind === 'non-catalog' ? checkSourcing(body, check) : { ...checkPlan(body, check), sourcing: null };
  const requirements = kind === 'non-catalog' ? {} : checkRequirements(body, plan.product, check);
  const contact = checkContact(body, check);
  const idempotencyKey = text(body.idempotencyKey);
  if (!KEY.test(idempotencyKey)) check.fail('idempotencyKey');

  if (check.errors.length) return { ok: false, errors: [...new Set(check.errors)] };
  return {
    ok: true,
    // A filled honeypot field (hidden from people): accepted, never delivered.
    spam: str(body.website, 200) !== '',
    value: {
      idempotencyKey,
      locale: body.locale === 'vi' ? 'vi' : 'en',
      kind,
      ...plan,
      requirements,
      notes,
      contact,
      consentVersion: consentVersionOf(body),
      context: sourceContext(body.context),
    },
  };
}
