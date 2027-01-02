import { inquiryFingerprint } from '@/features/trade-desk/fingerprint';
import { sameSecret } from '../inquiry/record-type';
import { isTrial } from '../pageOpen';

// Where a registration is kept: a transaction, apart from the leads of the sheets and their channels, which nothing here reaches.
//
// ponytail: the memory of one server process, for a review copy alone: it is empty again when the server stops, and another instance of a Preview does
// not see it. Real registrations need a database with the idempotency key unique; its adapter takes this one's place (`storeOf`), and until there
// is one the public site answers that it cannot take any (503), never a code.

const KEPT_MS = 24 * 3_600_000;
const MOST = 500;
/** One for every route of the process: each has a copy of this module. @type {Map<string, { record: any, content: string }>} */
const held = (globalThis.hmvTrialParcels ??= new Map());

/** A request without what each attempt may send anew: what a key is compared by. */
const contentOf = ({ context: _context, review: _review, ...request }) => inquiryFingerprint(request);

export const trialStore = {
  name: 'trial parcel store',
  kinds: ['parcel'],
  /**
   * The answer to a request that is already recorded, whatever has changed since (the answer was lost on the way): its code again, or `conflict` for
   * another order under the same key; null for a new one.
   */
  async again(request) {
    const prior = held.get(request?.idempotencyKey);
    if (!prior) return null;
    return prior.content === contentOf(request) ? { status: 'accepted', reference: prior.record.reference } : { status: 'conflict' };
  },
  async deliver(record, { idempotencyKey, request }) {
    held.set(idempotencyKey, { record, content: contentOf(request) });
    // Gone after a day, as the form says, whether or not anybody registers another one.
    setTimeout(() => held.delete(idempotencyKey), KEPT_MS).unref?.();
    if (held.size > MOST) held.delete(held.keys().next().value);
    return { reference: record.reference };
  },
  /** The registration of a code, for whoever holds its key; null alike when there is none and when the key is another's. */
  async find(reference, viewKey) {
    const found = [...held.values()].find(({ record }) => record.reference === reference);
    return found && sameSecret(found.record.viewKey, viewKey) ? found.record : null;
  },
  /** The same registration, changed. A database changes it only from the state it was read in. */
  async amend(record, change) {
    return Object.assign(record, change);
  },
};

/** The store of this deployment, or null where there is none: the public site, whatever is switched on. */
export const storeOf = env => (isTrial(env) ? trialStore : null);
