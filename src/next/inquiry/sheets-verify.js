import { randomUUID } from 'node:crypto';
import { createReference } from './reference.js';
import { inspectHeader, readStored, sheetsAdapter } from './sheets.js';

// The real-sheet verification (scripts/check-inquiry-sheet.mjs): delivers clearly labelled TEST inquiries through the
// adapter to test copies of the sheets, then reads back what the sheets hold, typed, and checks it. Nothing here
// trusts an answer of the adapter alone: a pass means the stored cells are right.

const PHONE = '0900000000';
const FORMULA = '=1+1';
const SERVICE = { id: 'vietnam-cambodia-consolidation', name: 'Vietnam–Cambodia Consolidation' };

/** A TEST record of `kind`: a leading-zero phone and a formula-like company, to be stored as text. No real contact data. */
function testRecord(kind) {
  const consol = kind === 'consol';
  return {
    reference: createReference(),
    createdAt: new Date().toISOString(),
    locale: 'en',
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
    consent: { contactAcceptedAt: new Date().toISOString() },
  };
}

/**
 * `targets` is `{ leads, consol }` (each `{ id, tab }`, test copies); `auth` the service account (`email`, `privateKey`).
 * Returns `[{ sheet, check, ok, detail }]`.
 */
export async function verifySheets({ targets, ...auth }) {
  const checks = [];
  const add = (sheet, check, ok, detail = '') => checks.push({ sheet, check, ok, detail });
  const count = async (target, key) => (await readStored({ target, key, ...auth })).length;

  for (const kind of ['leads', 'consol']) {
    const target = targets[kind];
    if (!target) {
      add(kind, 'configured', false, 'no test sheet configured for this destination');
      continue;
    }
    const header = await inspectHeader({ target, kind, ...auth });
    add(kind, 'required headers', header.missing_required.length === 0, header.missing_required.join(', '));
    if (header.missing_required.length) continue;

    const adapter = sheetsAdapter({ targets, ...auth });
    const other = targets[kind === 'leads' ? 'consol' : 'leads'];
    const key = randomUUID();
    const record = testRecord(kind);
    const attempt = async (what, run) => run().then(result => ({ result }), error => ({ error, what }));

    const first = await attempt('delivery', () => adapter.deliver(record, { idempotencyKey: key }));
    add(kind, 'delivery', !first.error, first.error?.message);
    if (first.error) continue;

    const rows = await readStored({ target, key, ...auth });
    const stored = rows[0]?.values ?? {};
    add(kind, 'the row was stored, once', rows.length === 1, `${rows.length} rows`);
    add(kind, 'stored Reference matches the one sent', stored.reference === record.reference);
    add(kind, 'phone kept as text with its leading zero', stored.whatsappphone === PHONE, typeof stored.whatsappphone);
    add(kind, 'formula-like input kept as text', stored.company === FORMULA, typeof stored.company);
    add(kind, 'destination, volume and source page stored', stored.destination === record.destination && stored.volume === record.volume && stored.sourcepage === record.source.page);
    add(kind, 'product or service stored', (kind === 'consol' ? stored.service : stored.product) === (kind === 'consol' ? SERVICE.name : record.product.name));
    add(kind, 'attribution stored', stored.utmsource === 'test' && stored.referrer === record.source.referrer);

    const retry = await attempt('retry', () => adapter.deliver({ ...record, reference: createReference() }, { idempotencyKey: key }));
    add(kind, 'a retry answers with the stored Reference', retry.result?.reference === record.reference, retry.error?.message);
    add(kind, 'a retry adds no row', (await count(target, key)) === 1);

    const changed = await attempt('conflict', () => adapter.deliver({ ...record, destination: 'TEST - changed' }, { idempotencyKey: key }));
    add(kind, 'the same key with another inquiry is a conflict', changed.error?.conflict === true, changed.error?.message ?? 'accepted');
    add(kind, 'the conflicting inquiry adds no row', (await count(target, key)) === 1);

    // Two server instances delivering one key at the same moment (separate adapters share nothing but the sheet): strict
    // uniqueness is not guaranteed, so one or two rows are acceptable, but both deliveries must succeed, nothing may be
    // deleted, and every row must still hold its data (a duplicate is kept for reconciliation, never cleared).
    const raced = randomUUID();
    const settled = await Promise.allSettled([1, 2].map(() => sheetsAdapter({ targets, ...auth }).deliver(testRecord(kind), { idempotencyKey: raced })));
    add(kind, 'two simultaneous deliveries both succeed', settled.every(s => s.status === 'fulfilled'), settled.find(s => s.status === 'rejected')?.reason?.message);
    const racedRows = await readStored({ target, key: raced, ...auth });
    add(kind, 'two simultaneous deliveries keep every row intact (a duplicate is kept, not deleted)', racedRows.length >= 1 && racedRows.length <= 2 && racedRows.every(r => r.values.company === FORMULA && r.values.reference), `${racedRows.length} row(s)`);

    if (other) add(kind, 'the other destination received nothing', (await count(other, key)) + (await count(other, raced)) === 0);
  }
  return checks;
}
