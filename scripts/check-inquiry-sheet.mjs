// Checks the Google Sheets lead delivery against a sheet, before Production is switched to it.
//
//   node --env-file=<file outside the repository> scripts/check-inquiry-sheet.mjs [--send-test]
//
// The environment is the one Vercel will hold (GOOGLE_SHEETS_CLIENT_EMAIL, GOOGLE_SHEETS_PRIVATE_KEY,
// GOOGLE_SHEETS_LEADS_ID, GOOGLE_SHEETS_LEADS_TAB; docs/inbound/TRADE_DESK_DELIVERY.md). Without a flag it only reads
// the header row and says which columns would be filled. With --send-test it also delivers one record labelled TEST,
// twice, and reports whether the retry was recognised: point it at a test copy of the sheet, never the live one.
import { randomUUID } from 'node:crypto';
import { inspectHeader, privateKeyFrom, sheetsAdapter } from '../src/next/inquiry/sheets.js';

const { GOOGLE_SHEETS_CLIENT_EMAIL: email, GOOGLE_SHEETS_PRIVATE_KEY: key, GOOGLE_SHEETS_LEADS_ID: id, GOOGLE_SHEETS_LEADS_TAB: tab } = process.env;
if (!email || !key || !id || !tab) {
  console.error('Set GOOGLE_SHEETS_CLIENT_EMAIL, GOOGLE_SHEETS_PRIVATE_KEY, GOOGLE_SHEETS_LEADS_ID and GOOGLE_SHEETS_LEADS_TAB.');
  process.exit(1);
}
const privateKey = privateKeyFrom(key);

const report = await inspectHeader({ email, privateKey, id, tab });
console.log(JSON.stringify(report, null, 2));
if (report.missing_required.length) {
  console.error(`The sheet needs the columns: ${report.missing_required.join(', ')}. Nothing was written.`);
  process.exit(1);
}

if (process.argv.includes('--send-test')) {
  const adapter = sheetsAdapter({ email, privateKey, targets: { leads: { id, tab } } });
  const idempotencyKey = randomUUID();
  const record = {
    reference: 'HMV-2026-TESTAA',
    createdAt: new Date().toISOString(),
    locale: 'en',
    product: { id: 'dried-cassava-chips', name: 'Dried cassava chips' },
    origin: '', destination: 'TEST - ignore', volume: '1 MT / month', application: '', transport: '', requirements: [],
    notes: 'TEST row from scripts/check-inquiry-sheet.mjs - delete',
    contact: { company: 'TEST - ignore', email: 'test@example.invalid', name: 'Test', phone: '0900000000' },
    source: { page: '/check', landingPage: '/check', referrer: '', utm: { source: '', medium: '', campaign: '' } },
    consent: { contactAcceptedAt: new Date().toISOString() },
  };
  await adapter.deliver(record, { idempotencyKey });
  const retry = await adapter.deliver({ ...record, reference: 'HMV-2026-TESTBB' }, { idempotencyKey });
  console.log(retry?.reference === 'HMV-2026-TESTAA' ? 'Test row written; the retry was recognised (no second row).' : 'Test row written, but the retry was NOT recognised: check the Idempotency Key column.');
}
