import { randomUUID } from 'node:crypto';
import { consentRecord } from '../../features/inquiries/messaging.js';
import { createReference } from './reference.js';
import { inspectHeader, readStored, sheetsAdapter } from './sheets.js';

// The real-sheet verification (scripts/check-inquiry-sheet.mjs): delivers clearly labelled TEST inquiries through the
// adapter to the sheets, then reads back what the sheets hold, typed, and checks it. Nothing here trusts an answer of the
// adapter alone: a pass means the stored cells are right.
//
// Everything runs one request after the other, the agricultural suite and then the logistics suite: Google allows 60
// reads a minute per user and the script spaces its calls to stay under it. The one deliberate concurrency is the pair of
// simultaneous deliveries of one key, which is what that check is about.

const PHONE = '0900000000';
const FORMULA = '=1+1';
const SERVICE = { id: 'vietnam-cambodia-consolidation', name: 'Vietnam–Cambodia Consolidation' };

/** A TEST record of `kind`: a leading-zero phone and a formula-like company, to be stored as text. No real contact data. */
function testRecord(kind) {
  const consol = kind === 'consol';
  return {
    reference: createReference(),
    createdAt: new Date().toISOString(),
    // The Record Type column marks these rows TEST: never counted as leads (record-type.js).
    recordType: 'TEST',
    locale: 'en',
    kind: consol ? 'logistics' : 'catalog',
    product: consol ? { id: SERVICE.id, name: SERVICE.name } : { id: 'dried-cassava-chips', name: 'Dried cassava chips' },
    ...(consol ? { service: SERVICE } : {}),
    origin: 'TEST origin',
    destination: 'TEST - ignore',
    volume: '1 MT / month',
    application: '',
    transport: '',
    requirements: consol ? [{ key: 'cargo', label: 'Cargo description', value: 'TEST cargo' }] : [],
    notes: 'TEST row - delete',
    contact: { company: FORMULA, email: 'test@example.invalid', name: 'Test', phone: PHONE },
    source: { page: '/check', landingPage: '/check', referrer: 'https://example.invalid', utm: { source: 'test', medium: 'test', campaign: 'test' }, ...(consol ? { cta: 'test' } : {}) },
    consent: consentRecord({}, new Date().toISOString()),
  };
}

/** What a delivery came to: `{ result }` or `{ error }`, never a throw. */
const attempt = run => run().then(result => ({ result }), error => ({ error }));

const count = async (ctx, target, key) => (await readStored({ target, key, ...ctx.auth })).length;

/** `required headers`: false (and nothing else is checked) when the sheet lacks one. */
async function verifyHeaders({ kind, target, auth, add }) {
  const { missing_required: missing } = await inspectHeader({ target, kind, ...auth });
  add(kind, 'required headers', missing.length === 0, missing.join(', '));
  return missing.length === 0;
}

/** The first delivery and what the sheet stored for it. Returns what the later checks need, or null when it failed. */
async function verifyStoredValues(ctx) {
  const { kind, target, targets, auth, add } = ctx;
  const adapter = sheetsAdapter({ targets, ...auth });
  const key = randomUUID();
  const record = testRecord(kind);

  const first = await attempt(() => adapter.deliver(record, { idempotencyKey: key }));
  add(kind, 'delivery', !first.error, first.error?.message);
  if (first.error) return null;

  const rows = await readStored({ target, key, ...auth });
  const stored = rows[0]?.values ?? {};
  const consol = kind === 'consol';
  add(kind, 'the row was stored, once', rows.length === 1, `${rows.length} rows`);
  add(kind, 'stored Reference matches the one sent', stored.reference === record.reference);
  add(kind, 'phone kept as text with its leading zero', stored.whatsappphone === PHONE, typeof stored.whatsappphone);
  add(kind, 'formula-like input kept as text', stored.company === FORMULA, typeof stored.company);
  add(kind, 'destination, volume and source page stored', stored.destination === record.destination && stored.volume === record.volume && stored.sourcepage === record.source.page);
  add(kind, 'product or service stored', (consol ? stored.service : stored.product) === (consol ? SERVICE.name : record.product.name));
  add(kind, 'attribution stored', stored.utmsource === 'test' && stored.referrer === record.source.referrer);
  return { adapter, key, record };
}

/** A sequential retry answers with the stored Reference and adds no row. */
async function verifyRetry(ctx, { adapter, key, record }) {
  const { kind, target, add } = ctx;
  const retry = await attempt(() => adapter.deliver({ ...record, reference: createReference() }, { idempotencyKey: key }));
  add(kind, 'a retry answers with the stored Reference', retry.result?.reference === record.reference, retry.error?.message);
  add(kind, 'a retry adds no row', (await count(ctx, target, key)) === 1);
}

/** The same key with another inquiry is a conflict and adds no row. */
async function verifyConflict(ctx, { adapter, key, record }) {
  const { kind, target, add } = ctx;
  const changed = await attempt(() => adapter.deliver({ ...record, destination: 'TEST - changed' }, { idempotencyKey: key }));
  add(kind, 'the same key with another inquiry is a conflict', changed.error?.conflict === true, changed.error?.message ?? 'accepted');
  add(kind, 'the conflicting inquiry adds no row', (await count(ctx, target, key)) === 1);
}

/**
 * Two server instances delivering one key at the same moment (separate adapters share nothing but the sheet): strict
 * uniqueness is not guaranteed, so one or two rows are acceptable, but both deliveries must succeed, nothing may be
 * deleted, and every row must still hold its data (a duplicate is kept for reconciliation, never cleared).
 * Returns the key used.
 */
async function verifySimultaneous(ctx) {
  const { kind, target, targets, auth, add } = ctx;
  const key = randomUUID();
  const settled = await Promise.allSettled([1, 2].map(() => sheetsAdapter({ targets, ...auth }).deliver(testRecord(kind), { idempotencyKey: key })));
  add(kind, 'two simultaneous deliveries both succeed', settled.every(s => s.status === 'fulfilled'), settled.find(s => s.status === 'rejected')?.reason?.message);
  const rows = await readStored({ target, key, ...auth });
  const intact = rows.length >= 1 && rows.length <= 2 && rows.every(r => r.values.company === FORMULA && r.values.reference);
  add(kind, 'two simultaneous deliveries keep every row intact (a duplicate is kept, not deleted)', intact, `${rows.length} row(s)`);
  return key;
}

/** Neither key reached the other destination's sheet. */
async function verifyIsolation(ctx, keys) {
  const { kind, targets, add } = ctx;
  const other = targets[kind === 'leads' ? 'consol' : 'leads'];
  if (!other) return;
  const first = await count(ctx, other, keys[0]);
  const second = await count(ctx, other, keys[1]);
  add(kind, 'the other destination received nothing', first + second === 0);
}

/** One destination's whole suite, in order; it stops where a later check would mean nothing. */
async function verifyDestination(kind, { targets, auth, add }) {
  const target = targets[kind];
  if (!target) {
    add(kind, 'configured', false, 'no test sheet configured for this destination');
    return;
  }
  const ctx = { kind, target, targets, auth, add };
  if (!(await verifyHeaders(ctx))) return;
  const first = await verifyStoredValues(ctx);
  if (!first) return;
  await verifyRetry(ctx, first);
  await verifyConflict(ctx, first);
  const raced = await verifySimultaneous(ctx);
  await verifyIsolation(ctx, [first.key, raced]);
}

/**
 * `targets` is `{ leads, consol }` (each `{ id, tab }`); `auth` the service account (`email`, `privateKey`) and, for a
 * paced run, `fetchImpl` and `timeoutMs`. The agricultural suite runs first, then the logistics one.
 * Returns `[{ sheet, check, ok, detail }]`.
 */
export async function verifySheets({ targets, ...auth }) {
  const checks = [];
  const context = { targets, auth, add: (sheet, check, ok, detail = '') => checks.push({ sheet, check, ok, detail }) };
  await verifyDestination('leads', context);
  await verifyDestination('consol', context);
  return checks;
}
