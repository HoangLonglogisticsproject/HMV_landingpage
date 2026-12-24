// Checks the Google Sheets lead delivery against real sheets, before Production is switched to it.
//
//   node --env-file=<file outside the repository> scripts/check-inquiry-sheet.mjs [--send-test | --duplicates]
//
// The environment is the one Vercel will hold (docs/inbound/TRADE_DESK_DELIVERY.md): GOOGLE_SHEETS_CLIENT_EMAIL,
// GOOGLE_SHEETS_PRIVATE_KEY, GOOGLE_SHEETS_LEADS_ID / _TAB and GOOGLE_SHEETS_CONSOL_ID / _TAB.
//
//   (no flag)     Reads each sheet's header row (read only): which columns are filled, left blank, missing. Exit 1 when
//                 an essential header is missing.
//   --send-test   Writes clearly labelled TEST inquiries to BOTH sheets and reads back what each sheet stored: the row,
//                 the Reference, the leading-zero phone and formula-like text as text, the retry, a reused key with
//                 another payload, two simultaneous deliveries, and that the other sheet received nothing. It writes TEST rows
//                 (company "=1+1", destination "TEST - ignore") and, on purpose, one duplicate pair per sheet for the race
//                 check: run it on sheets where that is acceptable (test copies, or live sheets whose rows may be
//                 marked or deleted afterwards). Exit 1 on any failed check.
//   --duplicates  Lists idempotency keys that occur in more than one row (read only; keys and row numbers only). Nothing is
//                 deleted: see the reconciliation procedure in docs/inbound/TRADE_DESK_DELIVERY.md.
//   --telegram-chats  Lists the channels the bot has seen (id and title) so the chat ids can be read: needs TELEGRAM_BOT_TOKEN
//                 only. Add the bot as an administrator to each private channel and post one message in it first.
//   --telegram-check  Reads (sends nothing) whether each configured channel is private, is the right one by its title and lets
//                 the bot post, and how many members it has: leads hold customers' contact details. Exit 1 on any problem.
//   --telegram-test   Sends one TEST message (no lead data) to TELEGRAM_LEADS_CHAT_ID and TELEGRAM_CONSOL_CHAT_ID.
import { findDuplicates, inspectHeader, privateKeyFrom, sheetTarget } from '../src/next/inquiry/sheets.js';
import { verifySheets } from '../src/next/inquiry/sheets-verify.js';
import { inspectChannel, seenChannels, sendTestMessage } from '../src/next/inquiry/telegram.js';

const env = process.env;
if (['--telegram-chats', '--telegram-check', '--telegram-test'].some(flag => process.argv.includes(flag))) {
  try {
    if (!env.TELEGRAM_BOT_TOKEN) throw new Error('Set TELEGRAM_BOT_TOKEN');
    if (process.argv.includes('--telegram-chats')) {
      const channels = await seenChannels(env.TELEGRAM_BOT_TOKEN);
      console.log(channels.length ? channels.map(c => `${c.id}  ${c.title}`).join(String.fromCharCode(10)) : 'No channel seen yet: add the bot as an administrator to the channel and post a message in it, then run this again.');
    } else if (process.argv.includes('--telegram-check')) {
      for (const [name, chat] of [['leads', env.TELEGRAM_LEADS_CHAT_ID], ['consol', env.TELEGRAM_CONSOL_CHAT_ID]]) {
        const { title, members, problems } = await inspectChannel(env.TELEGRAM_BOT_TOKEN, name, chat);
        console.log(problems.length ? `FAIL  ${name} ${title}: ${problems.join('; ')}` : `PASS  ${name} ${title}: private, the bot can post, ${members} members`);
        if (problems.length) process.exitCode = 1;
      }
      if (env.TELEGRAM_LEADS_CHAT_ID === env.TELEGRAM_CONSOL_CHAT_ID) { console.log('FAIL  both variables name the same channel'); process.exitCode = 1; }
    } else {
      for (const [name, chat] of [['leads', env.TELEGRAM_LEADS_CHAT_ID], ['consol', env.TELEGRAM_CONSOL_CHAT_ID]]) {
        if (!chat) { console.log(`FAIL  ${name} no chat id set`); process.exitCode = 1; continue; }
        await sendTestMessage(env.TELEGRAM_BOT_TOKEN, chat, `TEST (${name} channel): HMV lead notifications check, no lead. Ignore.`).then(
          () => console.log(`PASS  ${name} test message sent: confirm it arrived in the right channel`),
          error => { console.log(`FAIL  ${name} ${error.message}`); process.exitCode = 1; },
        );
      }
    }
  } catch (error) {
    console.error(`Check failed: ${error.message}`);
    process.exitCode = 1;
  }
  process.exit(process.exitCode ?? 0);
}
const targets = {
  leads: sheetTarget(env.GOOGLE_SHEETS_LEADS_ID, env.GOOGLE_SHEETS_LEADS_TAB),
  consol: sheetTarget(env.GOOGLE_SHEETS_CONSOL_ID, env.GOOGLE_SHEETS_CONSOL_TAB),
};
if (!env.GOOGLE_SHEETS_CLIENT_EMAIL || !env.GOOGLE_SHEETS_PRIVATE_KEY || !targets.leads) {
  console.error('Set GOOGLE_SHEETS_CLIENT_EMAIL, GOOGLE_SHEETS_PRIVATE_KEY, GOOGLE_SHEETS_LEADS_ID and GOOGLE_SHEETS_LEADS_TAB (and the CONSOL pair).');
  process.exit(1);
}
const auth = { email: env.GOOGLE_SHEETS_CLIENT_EMAIL, privateKey: privateKeyFrom(env.GOOGLE_SHEETS_PRIVATE_KEY) };

// Google's quota is 60 reads a minute per user: the verification makes many calls in a row, so they are spaced (one per
// 1.1 s, in order) and each delivery gets a longer deadline than in production.
let last = Promise.resolve();
const spaced = (url, init) => {
  const turn = last.then(() => new Promise(resolve => setTimeout(resolve, 1100)));
  last = turn;
  return turn.then(() => fetch(url, init));
};
const verification = { ...auth, fetchImpl: spaced, timeoutMs: 60_000 };
const configured = Object.entries(targets).filter(([, target]) => target);
let failed = false;
try {
  if (process.argv.includes('--send-test')) {
    for (const { sheet, check, ok, detail } of await verifySheets({ targets, ...verification })) {
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${sheet.padEnd(6)} ${check}${!ok && detail ? ` (${detail})` : ''}`);
      failed ||= !ok;
    }
    console.log(failed ? '\nNot verified: fix the failed checks (the TEST rows written are labelled).' : '\nVerified on these sheets. The TEST rows are labelled (company "=1+1", destination "TEST - ignore"): mark or delete them.');
  } else if (process.argv.includes('--duplicates')) {
    for (const [kind, target] of configured) {
      const duplicates = await findDuplicates({ target, ...auth });
      console.log(`${kind}: ${duplicates.length ? '' : 'no duplicate keys'}`);
      for (const { key, rows } of duplicates) console.log(`  ${key}  rows ${rows.join(', ')}  (row numbers move when the sheet is sorted: find the rows by this key; nothing was deleted)`);
      failed ||= duplicates.length > 0;
    }
  } else {
    for (const [kind, target] of configured) {
      const report = await inspectHeader({ target, kind, ...auth });
      console.log(`${kind}:`, JSON.stringify(report, null, 2));
      if (report.missing_for_management.length) console.error(`${kind}: add these headers to the right of the others, or their values are in Raw Payload only: ${report.missing_for_management.join(', ')}`);
      failed ||= report.missing_required.length > 0;
    }
    if (!targets.consol) console.error('No Consol sheet configured: route assessments will be refused.');
    if (failed) console.error('A sheet lacks essential headers (missing_required): add them; nothing was written.');
  }
} catch (error) {
  // The cause only: never the key or any lead data.
  console.error(`Check failed: ${error.message}`);
  process.exit(1);
}
process.exit(failed ? 1 : 0);
