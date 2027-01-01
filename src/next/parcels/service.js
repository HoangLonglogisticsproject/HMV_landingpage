/* global process -- the server environment: whether this is a review copy */
import { ENTRIES, PARCEL_SERVICE, STATES, orderErrors, readOrder, registrationOf, viewOf } from '@/features/parcels/contract';
import { orderOf, parcelErrors, readChoice, readParcel, standing } from '@/features/parcels/rules';
import { KEY, sourceContext } from '@/features/trade-desk/validation';
import { PARCELS_PATH } from '@/i18n/routes';
import { own } from '@/lib/own';
import { inquiryResponse, readJson } from '../inquiry/http';
import { SENDING_MS } from '../inquiry/laneBoard';
import { createReference } from '../inquiry/reference';
import { createInquiryService } from '../inquiry/service';
import { isPageOpen, isTrial } from '../pageOpen';
import { quoteOf } from './quote';
import { REVIEW_NAMES, situationOf } from './situation';
import { storeOf } from './store';
import { SAMPLE } from './tariff';

// The two endpoints of the two-way journey: a price for a parcel (nobody has to say who they are) and the registration of one, with its view.
// Both are 404 where the page is (pageOpen.ts). The prices, the lanes, the season and the clock are the server's at the moment of the request:
// what the page shows is never read as true, only compared.

/** The prices this deployment may show: the example on a review copy, none on the public site. */
export const tariffsOf = env => (isTrial(env) ? [SAMPLE] : []);

const NO_STORE = { headers: { 'cache-control': 'no-store' } };
const notFound = () => Response.json({ error: 'not_found' }, { status: 404 });
const reviewOf = request => {
  const address = new URL(request.url).searchParams;
  return Object.fromEntries(REVIEW_NAMES.map(name => [name, address.get(name)]));
};
const quoteAt = (parcel, at, { states }, tariffs) => quoteOf(parcel, { at, tariffs, state: states[parcel.way], season: parcel.way === 'out' && states.out.season });

/** POST /api/parcel-quote: a parcel (rules.js) → 200, its answer (quote.js) | 400 { error: 'invalid', fields } | 404 | 413 | 415 | 429. */
export async function quoteResponse(request, env = process.env) {
  if (!isPageOpen(PARCELS_PATH, env)) return notFound();
  const { body, refusal } = await readJson(request, env, 'quote');
  if (refusal) return refusal;
  const parcel = readParcel(body);
  const fields = Object.keys(parcelErrors(parcel));
  if (fields.length) return Response.json({ error: 'invalid', fields }, { status: 400 });
  const situation = await situationOf(reviewOf(request));
  return Response.json(quoteAt(parcel, situation.now, situation, tariffsOf(env)), NO_STORE);
}

const text = value => (typeof value === 'string' ? value : '');
/** The quote the customer saw, as the page says: when it was made and its total, or nulls where HMV had no price to show. Compared, never believed. */
const readSeen = seen => Object.fromEntries(['at', 'total'].map(name => [name, Number.isFinite(seen?.[name]) ? seen[name] : null]));

/**
 * Whether what the customer saw still stands, as codes: `quoteExpired`, its time is over; `quoteChanged`, HMV offers or asks something else now.
 * Either way they see the new answer and say yes again: nothing is recorded at a price they have not seen.
 */
function seenErrors(seen, now, quote, { total, held, choice }) {
  const isPriced = quote.status === 'priced';
  if (isPriced && seen.at !== null && (seen.at > now || now >= quote.until)) return ['quoteExpired'];
  const isSame = seen.total === total && (seen.at !== null) === isPriced && (total !== null) === isPriced && held.addOns.length === choice.addOns.length;
  return isSame ? [] : ['quoteChanged'];
}

/** The registration service (inquiry/service.js) over `store`. `review` in the body: a review address's words, set by the route alone. */
export function registrationService({ store, tariffs, situation = situationOf }) {
  const validate = async input => {
    const body = input && typeof input === 'object' ? input : {};
    const parcel = readParcel(body.parcel);
    if (Object.keys(parcelErrors(parcel)).length) return { ok: false, errors: ['parcel'] };
    const at = await situation(body.review ?? {}, SENDING_MS);
    const seen = readSeen(body.seen);
    const quote = quoteAt(parcel, seen.at ?? at.now, at, tariffs);
    if (quote.status === 'stopped') return { ok: false, errors: ['stopped', ...quote.reasons] };
    const choice = readChoice(body.choice);
    const held = standing(quote, choice);
    const { chosen, total, open, asks } = orderOf(quote, held);
    const order = readOrder(body.order);
    const key = text(body.idempotencyKey);
    const errors = [
      ...seenErrors(seen, at.now, quote, { total, held, choice }),
      ...Object.keys(orderErrors(order, { parcel, addOns: held.addOns, firm: !asks })),
      ...(body.service === PARCEL_SERVICE.id ? [] : ['service']),
      ...(KEY.test(key) ? [] : ['idempotencyKey']),
      ...(KEY.test(text(body.viewKey)) ? [] : ['viewKey']),
    ];
    if (errors.length) return { ok: false, errors: [...new Set(errors)] };
    return {
      ok: true,
      spam: text(body.website).trim() !== '',
      value: {
        kind: 'parcel', idempotencyKey: key, request: body, viewKey: body.viewKey, locale: body.locale === 'vi' ? 'vi' : 'en', service: PARCEL_SERVICE.id,
        parcel, choice: held, order, state: asks ? STATES.awaiting : STATES.registered, total, open, version: quote.version ?? '', weight: chosen?.weight ?? null, reasons: quote.reasons,
        context: sourceContext(body.context), entry: own(ENTRIES, body.from) ?? 'parcels_page',
      },
    };
  };
  // `HMV-P-…`: a code of its own, never taken for an inquiry's (`HMV-2027-…`) or a courier's number.
  const submit = createInquiryService({ adapter: store, validate, record: registrationOf, newReference: date => createReference(date).replace('HMV-', 'HMV-P-') });
  return async (body, context) => (await store?.again(body)) ?? submit(body, context);
}

const submit = registrationService({ store: storeOf(process.env), tariffs: tariffsOf(process.env) });
/** Everything recorded on a review copy is a test, a local one too: nobody's order. */
const TEST_ENV = env => (isTrial(env) ? { ...env, VERCEL_ENV: 'preview' } : env);

/** POST /api/parcel-registration: the answers of inquiry/http.js, 404 where there is no page. */
export const registrationResponse = (request, env = process.env) =>
  (isPageOpen(PARCELS_PATH, env) ? inquiryResponse(request, (body, context) => submit({ ...body, review: reviewOf(request) }, context), TEST_ENV(env)) : notFound());

/** The code and the key of a link to a registration, as the page sends them: in a header, so in no address and no log of addresses. */
export const VIEW_HEADER = 'x-hmv-registration';

/** GET /api/parcel-registration: what the link of a registration shows (contract.js viewOf) | 404. */
export async function viewResponse(request, env = process.env) {
  const [reference = '', viewKey = ''] = (request.headers.get(VIEW_HEADER) ?? '').split('.');
  const record = isPageOpen(PARCELS_PATH, env) && await storeOf(env)?.find(reference, viewKey);
  return record ? Response.json(viewOf(record), NO_STORE) : notFound();
}
