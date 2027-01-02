/* global process -- the server environment: whether this is a review copy */
import { SEASON } from '@/data/logistics/giftSeason';
import { BEGINS, ENTRIES, PARCEL_SERVICE, orderErrors, readOrder, registrationOf, requestKind, viewOf } from '@/features/parcels/contract';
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
import { answered, readWeighing, weighed } from './weighing';

// The two endpoints of the two-way journey: a price for a parcel (nobody has to say who they are) and the registration of one, with its view and what
// follows its weighing. Both are 404 where the page is (pageOpen.ts). The prices, the lanes, the season and the clock are the server's at the moment of the request:
// what the page shows is never read as true, only compared.

/** The prices this deployment may show: the example on a review copy, none on the public site. */
export const tariffsOf = env => (isTrial(env) ? [SAMPLE] : []);

const NO_STORE = { headers: { 'cache-control': 'no-store' } };
const notFound = () => Response.json({ error: 'not_found' }, { status: 404 });
const reviewOf = request => {
  const address = new URL(request.url).searchParams;
  return Object.fromEntries(REVIEW_NAMES.map(name => [name, address.get(name)]));
};
const quoteAt = (parcel, at, { states }, tariffs) => quoteOf(parcel, { at, tariffs, state: states[parcel.way], season: states[parcel.way].season });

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
  // Where there are packages, one is chosen; one that HMV quotes has no total on the page either.
  const isSame = seen.total === total && (seen.at !== null) === isPriced && (held.pkg !== '') === isPriced && held.addOns.length === choice.addOns.length;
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
    const { chosen, extras, total, open, asks } = orderOf(quote, held);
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
        parcel, choice: held, order, state: BEGINS[requestKind(quote, asks)], total, open, weight: chosen?.weight ?? null, reasons: quote.reasons,
        price: { version: quote.version ?? '', at: quote.at ?? null, package: chosen?.price ?? null, surcharges: quote.surcharges, addOns: extras, fees: quote.fees },
        campaign: at.states[parcel.way].event ? SEASON.code : 'REGULAR', context: sourceContext(body.context), entry: own(ENTRIES, body.from) ?? 'parcels_page',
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

/** The registration a request holds the link of, or null: none there, another's key, or no page. */
async function heldBy(request, env) {
  const [reference = '', viewKey = ''] = (request.headers.get(VIEW_HEADER) ?? '').split('.');
  return isPageOpen(PARCELS_PATH, env) ? await storeOf(env)?.find(reference, viewKey) ?? null : null;
}
/** GET /api/parcel-registration: what the link of a registration shows (contract.js viewOf) | 404. */
export async function viewResponse(request, env = process.env) {
  const record = await heldBy(request, env);
  return record ? Response.json(viewOf(record), NO_STORE) : notFound();
}

/**
 * PATCH /api/parcel-registration: what HMV's scale said (`{ kg, l, w, h, fees }`), or the customer's word on the price that followed (`{ answer: 'accept' | 'decline' }`)
 * → what the link shows then | 400 | 404 | 409, nothing to weigh or to answer.
 *
 * ponytail: on a review copy alone, where whoever holds the link plays both parts. With real parcels only operations weigh, signed in to their own
 * system, and a yes to more money is given on the registrant's own phone or email: the link may have been passed on.
 */
export async function amendResponse(request, env = process.env) {
  const record = isTrial(env) ? await heldBy(request, env) : null;
  if (!record) return notFound();
  const { body, refusal } = await readJson(request, env, 'quote');
  if (refusal) return refusal;
  const said = body?.answer === undefined ? readWeighing(body) : body;
  if (!said) return Response.json({ error: 'invalid', fields: ['size'] }, { status: 400 });
  const change = said === body ? answered(record, body.answer) : weighed(record, said, tariffsOf(env));
  if (!change) return Response.json({ error: 'conflict' }, { status: 409 });
  return Response.json(viewOf(await storeOf(env).amend(record, change)), NO_STORE);
}
