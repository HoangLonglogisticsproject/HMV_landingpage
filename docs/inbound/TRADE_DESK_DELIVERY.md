# HMV Trade Desk delivery

Where a buyer's inquiry goes after **Send Request**, and what the buyer sees.

The Trade Desk is a chat-first sales conversation, deterministic (no generated text). HMV asks three things: the
product (already known when opened from a product page), the delivery destination and the expected volume. All three
known: **ready for quotation**, routed to HMV Sales (**Request Quotation**). A buyer still exploring can say so at any
question after the product: routed to HMV Customer Service (**Discuss with HMV**). Contact details are asked last, in
an inline card. Technical and logistics points (specifications, Incoterm, packaging, certification, transport) are
never asked: they belong to the commercial discussion. The inquiry contract keeps `application`, `transport` and
`requirements` for earlier inquiries; the desk sends them empty and fills nothing in. The route (Sales · RFQ or
Customer Service) follows from what the record holds: product, destination and volume, or not.

**The official flow (owner, 2026-12-24): Landing Page → inquiry API → Google Sheets + Telegram** (`INQUIRY_DELIVERY=sheets`).
Google Sheets is HMV's lead management system, not a backup: every lead is there, and its status, owner, quotation, result and
win/loss reason are kept there by hand. Telegram only announces a new lead to Sales; it holds no status. The CMS is not deployed
and takes no lead. The n8n webhook below is the earlier path.

```
Trade Desk (browser) ── POST /api/inquiry (same origin) ──► app/api/inquiry/route.ts
                                                            │ validateInquiry (src/features/trade-desk/validation.js)
                                                            ▼
                                            inquiry service (src/next/inquiry/service.js)
                                                            │ delivery adapter (src/next/inquiry/adapters.js)
                                                            ▼
Earlier      INQUIRY_DELIVERY=webhook ──► n8n production webhook (JSON record, HMAC-signed, idempotency-key header)
                                                            │ n8n Switch, default branch
                                                            ▼
                                  Agricultural Trade workflow ──► Google Sheet `HMV Inbound Leads`
                                                                  + the agricultural idempotency table

Official           INQUIRY_DELIVERY=sheets ──► Google Sheets API (service account) ──► the lead sheet, one row per inquiry
                   (or sheets+webhook: the n8n webhook only if the sheet write fails)

Optional, future   INQUIRY_DELIVERY=cms ──► HMV CMS POST /api/v1/integrations/trade-inquiries (server to server,
                                            HMAC-signed) ──► CMS Sales Inbox + notification email
```

The browser only ever calls `/api/inquiry` (and, for route assessments, `/api/route-assessment`) on this site. The
webhook and CMS addresses and secrets are server-side variables, never `NEXT_PUBLIC_*`; no CMS URL, secret or signing
header is in any client chunk (checked by `tests/next/trade-desk.local-build.spec.js`). No CORS list is involved.

## Delivery adapters

`INQUIRY_DELIVERY` picks one; anything missing or invalid means **no adapter**, and `/api/inquiry` answers 503 so the
buyer sees the failure state (nothing is silently dropped).

| `INQUIRY_DELIVERY` | Needs | Use |
| --- | --- | --- |
| `webhook` | `INQUIRY_WEBHOOK_URL` (https), optional `INQUIRY_WEBHOOK_SECRET` | The n8n production webhook (below) |
| `sheets` | the `GOOGLE_SHEETS_*` variables (below) | Direct delivery to the Google Sheets lead sheet, without n8n |
| `sheets+webhook` | the `GOOGLE_SHEETS_*` variables and `INQUIRY_WEBHOOK_URL` (https) | The sheet first; the n8n webhook only when the sheet write fails (the safety net while the sheet is proven) |
| `cms` | `CMS_INQUIRY_URL` (https; `http://localhost`/`127.0.0.1` allowed for local testing), `CMS_INQUIRY_SECRET` (≥ 32 characters) | Optional, future system of record; not used in Production |
| `log` | not production | Local development: keeps inquiries in memory, logs the reference only |

`CMS_INQUIRY_URL` is the full endpoint, e.g. `https://<cms-api-host>/api/v1/integrations/trade-inquiries`.
`CMS_INQUIRY_SECRET` equals the CMS's `TRADE_INQUIRY_INGEST_SECRET` (generate with `openssl rand -hex 32`).
Never prefix any of these variables with `NEXT_PUBLIC_`.

## Direct Google Sheets delivery (no n8n)

`src/next/inquiry/sheets.js`. The inquiry becomes one row of the lead sheet, written server to server with a Google
service account (an RS256-signed JWT exchanged for an access token; no library, no other platform). Commodity
inquiries of the catalogue go to `HMV Inbound Leads`, everything else to `HMV - Consol VN Cambodia Leads` (see
"Lead classification" below); each sheet is a tab the service account can edit. Per delivery: read the header row, check it, look the key up, append, **read back**.

### Lead classification

`src/next/inquiry/classification.js` is the only place that decides it, for the sheet, the channel and the message alike.
It reads the validated contract (which form, which product), never the page or the campaign, so a lead without
attribution is classified all the same.

| Form | Lead Group (sheet and channel) | Brand | Service Category | Inquiry Type |
| --- | --- | --- | --- | --- |
| Quick RFQ, Trade Desk: a catalogue product | Agricultural | HMV Global AgriTrade | `Agricultural Products`, or `Raw Materials` (cassava chips, tapioca starch) | `RFQ` |
| Trade Desk: a product outside the catalogue, agricultural or not | Logistics | HMV Global Sourcing | `Supplier Discovery` | `Sourcing Request` |
| Vietnam–Cambodia route assessment | Logistics | HMV Global Logistics | `Vietnam–Cambodia Consolidation` | `Route Assessment` |
| Contact page, ocean freight | Logistics | HMV Global Logistics | `Ocean Freight` | `Freight Quotation` |
| Contact page, air freight | Logistics | HMV Global Logistics | `Air Freight` | `Freight Quotation` |
| Contact page, transit cargo | Logistics | HMV Global Logistics | `Transit Cargo` | `Transit Quotation` |
| Contact page, customs and documents | Logistics | HMV Global Logistics | `Customs & Documents` | `Customs Advice` |
| Contact page, "advice needed" | Logistics | HMV Global Logistics | `General Logistics` | `Consultation Request` (no service is named: Sales asks) |
| Contact page opened before the form asked what is needed, or with `FREIGHT.on = false` | Logistics | HMV Global Logistics | `Customs & Cross-border Operations` | `Shipment / Customs Inquiry` (as those requests have always been filed) |
| Partnership assessment | Logistics | HMV Global Commerce Network | `B2B Cargo & Fulfillment Network` | `Partnership` |
| Gift parcel of an individual, on a lane HMV has confirmed (see "Intakes behind a switch") | Logistics | HMV Global Logistics | `International Gift Parcels` | `Gift Parcel Review` |
| The same, while the lane has no schedule or is past Tết's: advice, or a quotation, as the customer chose | Logistics | HMV Global Logistics | `International Gift Parcels` | `Gift Parcel Consultation` or `Gift Parcel Quotation` |
| Short gift request (same page), to one of the nine featured destinations | Logistics | HMV Global Logistics | `International Gift Parcels` | `Gift Parcel Consultation` or `Gift Parcel Quotation` |
| Short gift request to any other country or territory, `Somewhere else` included | Logistics | HMV Global Logistics | `International Gift Parcels` | `Gift Parcel Route Inquiry` |
| A parcel either way (`/international-parcels`, not on the public site; `PARCEL_JOURNEY.md`): registered at a price the customer saw; a price HMV owes; a route nobody has confirmed | Logistics | HMV Global Logistics | `International Parcels` | `Parcel Registration`; `Parcel Quotation`; `Parcel Route Inquiry` |
| Where is my parcel (`/parcel-status`): support, not a sales lead | Logistics | HMV Global Logistics | `Customer Support` | `Parcel Status Request` |
| Import of HMV Global AgriTrade, U.S. corn and soybeans (same section) | Agricultural | HMV Global AgriTrade | `United States Imports` | `Buyer Interest` or `Supplier Introduction` |

An inquiry no row covers (a new form nobody added here, a record without a known product) is **not** given a group or a
brand: it is stored as `Unclassified` / `Manual Review`, on the logistics sheet when it has a shipment form's service and on
the first sheet otherwise, its message is titled `CHECK BY HAND`, and the log names its key. No form of the site produces one
today. The four values fill the
**optional** columns `Lead Group`, `Brand`, `Service Category` and `Inquiry Type`: add these headers to the right of the
existing columns of both sheets. Without them the values are in
`Raw Payload` only (`classification`): the log and the setup check name the missing columns.
Before this classification was deployed, sourcing requests went to `HMV Inbound Leads`: the rows already there stay there.

#### Brand names

Since 2026-12-31 the site and new records name the brands in full. The codes inside `classification.js` are the former names, and
`BRAND_LABELS` there turns each into the name `Brand` and the message show. Rows written before keep the value they have: nothing rewrites
them, and no column, tab, channel, service id or key changed. A report or a filter over both periods counts the two values of a line as one:

| `Brand` before | `Brand` since | Lead group |
|---|---|---|
| `HMV Global AgriTrade` | `HMV Global AgriTrade` | Agricultural |
| `HMV Global Logistics` | `HMV Global Logistics` | Logistics |
| `HMV Global Sourcing` | `HMV Global Sourcing` | Logistics |
| `HMV Global Commerce Network` | `HMV Global Commerce Network` | Logistics |

### Preferred contact channel

Every inquiry form asks, optionally, "How would you prefer us to contact you?": WhatsApp, WeChat, Zalo, Telegram, LINE,
KakaoTalk or Email. One module holds the channels and their rules for the forms and the server
(`src/features/inquiries/messaging.js`), one component shows them (`MessagingPreference.jsx`). In the request:
`contact.preference` (a channel's id), `contact.messaging` (the phone number or ID) and `consent.messaging` (`true`). For a
messaging app the last two are required, else a 400 on `contact.messaging` or `consent.messaging`; for `email` neither is
accepted: the business email is the contact and the general consent covers it. Without a preference the request and
the fingerprint are exactly the ones from before. HMV writes to the buyer by hand; no messaging API is connected.

Four **optional** columns, for both sheets, to the right of the existing ones:

| Column | Value |
| --- | --- |
| `Messaging Preference` | `WhatsApp`, `WeChat`, `Zalo`, `Telegram`, `LINE`, `KakaoTalk`, `Email`, or blank. `Phone call` from the form of parcels both ways alone, which asks for it |
| `Messaging Contact` | The number or ID on that app; blank for Email (see `Business Email`) |
| `Inquiry Processing Consent` | `Yes`: the form's general checkbox ("HMV may process this inquiry and reply to me"), without which nothing is accepted. `Consent At` is when the server received it, not when the box was ticked |
| `Messaging Contact Consent` | `Yes`: the chosen app's own checkbox. `Not provided`: no app was chosen (or email), so HMV must not write on one. Never derived from the first |

**Evidence of consent.** `consent` in `Raw Payload` also holds the words the buyer ticked (`processingText`, `messagingText`), their
`version`, and the privacy notice linked beside them (`privacyVersion`, its date, and `privacySha256`, the hash of its whole text).
**The times are the server's when it received the inquiry** (`processingReceivedAt`, `messagingReceivedAt`, equal: one send carries
both boxes; `Consent At` is the same time). The moment the buyer ticked a box is not captured: `checkboxTickedAt` is always
`Not recorded`, so never quote these times as the time of the click. With `source`, `locale` and `reference` that is who agreed to
what and where: find the row by `Reference` and read its `Raw Payload`. It shows which notice was linked, not that it was read.

**Getting a notice's text back.** `/privacy` always shows the latest notice, so its address is not evidence. The text of an earlier one
is in Git: `git log -S"PRIVACY_UPDATED = '<privacyVersion>'" -- src/data/company/privacy.js src/data/privacy.js` finds the commit, and
`privacy.js` with `companyFacts.js` at that commit is the text. It is the right one when the SHA-256 of `JSON.stringify(privacyCopy)`
is the record's `privacySha256`. The notice of 2026-12-01 (`f12ffc28…`, before the versions) is at `a577de7`. HMV should keep that JSON for each notice outside Git too.
The versions are in
`src/features/inquiries/consentText.js`, append only: a new wording or a new privacy notice is a new version. `Not recorded`: the page
was older than the versions. Rows from before have `contactAcceptedAt` and no text.

Without the columns nothing fails: the values are in `Raw Payload` (`contact.preference`, `contact.messaging`,
`consent.inquiryProcessing`, `consent.messagingContact`, and `consent.messagingReceivedAt` for an app). The webhook record carries the same keys. The CMS contract does
not have them (`cmsPayload` leaves them out): add them there before `INQUIRY_DELIVERY=cms` is used.

### The sheet's headers are the column mapping

A header the adapter knows (matched ignoring case, spaces and punctuation) is filled; any other column (`Status`,
`Owner`, notes of the sales team, ...) is left blank and never touched. Existing rows, column order and data are not
changed: the adapter only appends rows .

Known headers: `Received At`, `Reference`, `Language`, `Service`, `Product`, `Origin`, `Destination`, `Volume`,
`Application`, `Transport`, `Requirements`, `Cargo`, `Frequency`, `Company`, `Contact Name`, `Business Email`,
`WhatsApp / Phone`, `Source Page`, `Landing Page`, `CTA Source`, `Referrer`, `UTM Source`, `UTM Medium`,
`UTM Campaign`, `Notes`, `Consent At`, `Idempotency Key`, `Raw Payload` (the whole record as JSON), and the optional
`Inquiry Kind` (`Catalog` / `Non-catalog` / `Logistics`), `Sourcing Category` and `Record Type` (`PRODUCTION` / `TEST`),
filled when the sheet has them (see "Sourcing requests and Record Type" below).

For the reports of a campaign, five more **optional** headers (2027-01, R5.2): `UTM Content` (the advert or the post), `Traffic Type` (`Paid social`,
`Paid`, `Organic social`, `Email`, `Campaign`, `Organic search`, `Referral`, `Direct or unknown`; `src/next/inquiry/traffic.js`), and of a gift request `Destination Code`
(`US`, `JP`, `OTHER`), `Requester Role` (`VN_SENDER`, `OVERSEAS_FAMILY`) and `Campaign` (`TET_2027`, `REGULAR`). HMV adds them at the right end of row 1, in
any order; until then a request is stored exactly as before, and the same facts are in `Notes` and `Raw Payload`.

**A parcel's way, in columns of their own** (2027-01-02, for parcels both ways). One `Destination` cannot say where a parcel comes from, where it goes and which market it is business with, so each has a header, optional like the five above:

| Header | Says | A gift from Vietnam to Japan | A parcel from the U.S. to Vietnam |
| --- | --- | --- | --- |
| `Shipping Direction` | `OUTBOUND_FROM_VN`, `INBOUND_TO_VN` | `OUTBOUND_FROM_VN` | `INBOUND_TO_VN` |
| `Origin Country Code` | where the parcel leaves from | `VN` | `US` |
| `Destination Country Code` | where it is delivered | `JP` | `VN` |
| `International Market` | the country HMV does this business with, whichever end it is | `JP` | `US` |
| `Requester Role` | who asks, and on which side | `VN_SENDER` or `OVERSEAS_FAMILY` | `OVERSEAS_SENDER`, `VN_RECIPIENT`, `ORGANISER` |
| `Payer Role` | who pays, the same words | blank: the gift form does not ask | `VN_RECIPIENT` |
| `Campaign` | the season the site was in; never a promise of a date | `TET_2027` or `REGULAR` | the same |

- **Rows that are there already stay as they are.** `Destination Code` keeps working: it is the same value as `Destination Country Code`, under the older name. A report over both fills the older rows with
  `=IF(NewColumn<>"", NewColumn, OldColumn)`; every older gift row is `OUTBOUND_FROM_VN`, origin `VN`.
- `OVERSEAS_FAMILY` (the gift form) and `OVERSEAS_RECIPIENT` (the two-way form) are the same person: somebody abroad who receives a parcel from Vietnam. The gift form keeps its word, so that a request sent twice is still known as one.
- Freight requests leave these blank: that form asks for places in the customer's own words, and nobody guesses a code from them.
- `UTM …` say which post or advert brought the visitor, `Campaign` which season the site was in, `Service Category` which service, `Inquiry Type` what is asked. Four questions, never one column.

**Required headers, otherwise the delivery fails and nothing is written** (so no essential field disappears because
its column was named differently):

| Sheet | Required |
| --- | --- |
| both | `Received At`, `Reference`, `Idempotency Key`, `Destination`, `Volume`, `Company`, `Business Email`, `WhatsApp / Phone`, `Source Page`, `Referrer`, `UTM Source`, `UTM Medium`, `UTM Campaign`, `Raw Payload`, and a header in cell A1 |
| Inbound Leads | `Product` |
| Consol | `Service`, `Origin`, `Cargo`, `CTA Source` |

If an existing column carries the same meaning under another name, say so (or rename the header cell, which sales
formulas may depend on): the real header rows have **not** been checked against this list yet; run the setup check
below first and send the `missing_required` / `left_blank` output, and the mapping is adjusted to the real names.

### Values and idempotency

- **RAW input.** Every cell is written RAW: a phone number keeps its leading zero and `+`, text starting with `=`,
  `+`, `-` or `@` is text, never a formula.
- **The sheet is the idempotency store** (no Redis, database or other service). A key already in `Idempotency Key`
  appends nothing and the buyer gets the reference stored in that row, from whichever server instance handles the
  retry. The same key with another inquiry (compared with the row's `Raw Payload`, ignoring reference and times) is a
  **409 conflict**, the existing contract, and stores nothing. A row that has the key but no valid `Reference` fails
  until someone repairs it (it is not delivered anywhere else).
- **One row, one response.** The stored row is read whole in a single request and its key is checked in what was read, so
  the reference and the payload always belong to the key even if Sales sorts the tab meanwhile (the lookup is repeated
  if the row moved; if it keeps moving the delivery fails, as stored, and is not sent to the webhook).
- **Persistence is the read-back.** After the append the key column is read again: the row must be there, or the
  delivery fails (and is flagged as possibly stored). Google's answer alone is not accepted.
- **A write without an answer is looked for at once.** The append has 70% of the time left; when it gets no answer, a 5xx or no
  confirmation, the rest is used to read the key column: a row found there is a stored lead like any other, accepted and announced.

### The limit that remains: strict uniqueness is not guaranteed

Google Sheets has no unique constraint and no conditional append, and the app has no lock shared by its server
instances (and none is added: no Redis, no paid locking service, no extra database for this volume). So two deliveries
of **one key at the same instant** (a double submit that lands on two instances) can both pass the first check and both
append. **Strict cross-instance uniqueness is not guaranteed.** What the adapter does instead:

- It **detects** it: after every append the key column is read back; when the key is in more than one row, the delivery
  logs `the key is in N rows of "<tab>": reconcile by Idempotency Key (nothing was deleted)` (key and tab only, no lead
  data), and both buyers are answered with the reference stored in the **first** row holding the key.
- It **rejects a conflict where it sees one**: the same key with a different payload (compared with the first row's
  `Raw Payload`) is a 409, whether the other row was there before the request or appeared during it. Both rows stay.
- A sourcing request is also looked for on the agricultural sheet, where these were stored until 2026-12: found there, it gets that
  row's Reference, with no second row and no message. While that sheet cannot be read, nothing is stored and the buyer retries.
- Any other inquiry whose key is on the other sheet is a conflict (409). That check is best effort, a third of the time limit: when the
  other sheet does not answer, the lead is stored all the same and the log says `not checked for the key`. The forms draw a new key for
  new content, so only a caller of the API can get there.
- It **never deletes or clears anything.** Row numbers change whenever Sales sorts, filters, inserts or moves rows, so
  an automatic cleanup by row number could erase a legitimate lead; a duplicate kept for reconciliation costs a minute,
  a lead deleted by mistake cannot be recovered. A duplicate row is therefore a normal, harmless-to-data outcome.
- A normal retry (a lost response, a second click once the first has been stored) is **not** affected: it finds the key
  and appends nothing.

**Reconciling duplicates (non-destructive):**

1. `node --env-file=<file> scripts/check-inquiry-sheet.mjs --duplicates` lists each key that occurs in more than one row
   (the key and the row numbers *now*, no lead data). Or mark them in the sheet: conditional formatting on the
   Idempotency Key column with the custom formula `=COUNTIF(S:S,S2)>1` (replace S with that column's letter).
2. Find the rows **by the key** (Data → filter, or Ctrl+F), never by remembered row numbers.
3. Compare them. Rows of one inquiry have the same `Raw Payload` apart from `Reference` and `Received At`. Keep the one
   the buyer was shown (the first row's `Reference`).
4. Mark the others instead of deleting: put `DUPLICATE of <Reference>` in the Status (or Notes) column. Delete a marked
   row only later, after a person has checked it, and only if your process allows deleting leads.
5. Two rows with the same key but a different payload are two inquiries (one got the 409): keep both, contact the buyer
   if in doubt.

**Accepted by the owner (2026-11-29)**: the concurrent duplicate-race limitation and the non-destructive reconciliation
above are the intended design, with no Redis, database or paid service added. It is mitigated by detection and
reconciliation, not fixed: the review thread on `sheets.js` about the check-then-append race stays open as a record of
that. A strict guarantee would need a lock the site does not have (for example Google Apps Script `LockService` in front
of the sheet, or a database).

### Failures, recovery and what is not promised

| What happens | The buyer | The lead |
| --- | --- | --- |
| Google or the network fails **before** the append (token, header, lookup), or refuses the write (4xx) | 502 "could not be sent": answers kept, **Try again** (same key), email draft | Not stored. With `sheets+webhook`: sent to the n8n webhook instead |
| The write gets no answer, a timeout, a 5xx or is not confirmed, **and** its row is not found right after (or that look fails too); or confirmed but not found on read-back | 502 `unconfirmed`: "could not confirm that your request was recorded", **Try again** (same key), **no** email draft (it could make a second lead) | **May be stored.** Never sent to the webhook (n8n cannot see the sheet's keys). The buyer's retry finds the row and shows its reference, or writes it |
| Google confirms the write, but the read-back cannot be made (timeout, quota) | Accepted, with its reference | Stored. The missed duplicate check is logged by key (`stored in "<tab>", read-back not made`): run `--duplicates` |
| A stored row needs repair (no valid `Reference`), or the key is used for another inquiry | 502 / 409 | Left as it is; fix the row by hand |

**Google's quota.** The Sheets API allows 60 reads per minute per user; a delivery makes three reads and one write
(a retry of a stored key, three reads), so a burst of more than about 15 new inquiries in a minute is answered by
Google with 429. That delivery is **not** stored (a 429 is a refusal, flagged as certainly not written) and the buyer
sees the failure state and retries. Normal volume is far below this; if it ever is not, ask Google to raise the quota
(Google Cloud → IAM & Admin → Quotas) before adding anything else. The verification script spaces its calls (1.1 s) to
stay under it.

**There is no durable lead queue.** While Google (or the service account's access) is down, a buyer who closes the
page without retrying or emailing is lost: the server keeps nothing but a log line with the idempotency key. Zero loss
is not promised. What exists: nothing is reported as sent unless the row was read back; the buyer keeps their answers
and can retry or use the email draft. To limit exposure: alert on the log line `not delivered` (Vercel → Logs → alerts,
or a log drain), watch Google Workspace status, and keep the CMS adapter (optional system of record, `INQUIRY_DELIVERY=cms`)
in mind as the durable store if loss ever matters more than cost. Any further fallback adds a store to operate.

With `sheets+webhook`: the retry **after a successful webhook fallback** is not deduplicated. The webhook (n8n) and the
sheet do not share a key store, so if the buyer retries a submission the webhook already took (a lost response), and
the sheet has recovered, the sheet appends another row for it. Cross-destination deduplication is **not** provided.
`sheets+webhook` is therefore a transitional mode: **the final production mode is `sheets`**, once the sheets are
verified, and **a lapsed or expired n8n is not a recovery path**; keep `INQUIRY_WEBHOOK_*` only while that webhook is
actually operational (rollback = set `INQUIRY_DELIVERY=webhook` and redeploy). Time budget: the browser waits 15 s for
`/api/inquiry`; `sheets` alone allows 10 s, and in `sheets+webhook` each attempt gets 6 s (12 s together).

### Telegram notifications (new leads)

`Next.js API → Google Sheets → Telegram`. `src/next/inquiry/telegram.js`, the Bot API called directly (no n8n, no
other platform). Two **private channels**: *HMV Agricultural Leads* (Trade Desk and Quick RFQ inquiries) and *HMV
Logistics Leads* (shipments, sourcing requests, partnerships), each with the bot as an administrator.

| Variable (server-side) | Value |
| --- | --- |
| `TELEGRAM_NOTIFICATIONS_ENABLED` | `true` to send; anything else (or unset) sends nothing |
| `TELEGRAM_BOT_TOKEN` | The BotFather token (`123456789:AA...`) |
| `TELEGRAM_LEADS_CHAT_ID` | Numeric id of the agricultural channel (`-100...`) |
| `TELEGRAM_CONSOL_CHAT_ID` | Numeric id of the logistics channel (without it logistics leads are stored but not announced) |

A message, plain text (no parse mode, so nothing in it is read as markup), built from the **stored** record. An example
(made-up data):

```
NEW HMV INQUIRY

Lead Group: LOGISTICS
Brand: HMV Global Sourcing
Service Category: Supplier Discovery
Inquiry Type: Sourcing Request

Company: Example Co
Contact Name: Linh
Business Email: buyer@example.com
Phone: 0912345678
Messaging Preference: WeChat
Messaging Contact: linh_88
Inquiry Processing Consent: Yes
Messaging Contact Consent: Yes

Product: Not in catalogue: Recycled PET flakes, clear
Product Group: Industrial raw materials
Destination: Singapore
Volume: 500 MT / month
Notes: Monthly contract

Source Page: /trade-solutions
Landing Page: /
Referrer: https://www.google.com
UTM Source: linkedin

Reference: HMV-2026-7KQ4XM
Received At: 2026-12-24T08:00:00.000Z
Language: en
Google Sheets: https://docs.google.com/spreadsheets/d/<sheet id>/edit
```

**Everything Sales needs, by the owner's decision (2026-12-24):** the customer's contact details, consent, requirement and notes
are in the message. Each value is the sheet's own cell (`cellOf`, `sheets.js`), so the two never differ. A shipment shows
`Cargo`, `Frequency` and `CTA Source` (the Trade Desk and the Quick RFQ have no such code); a line without a value is left out. The message holds personal data, therefore:

- **The privacy notice says so** (`src/data/company/privacy.js`): a change to what the message holds changes the notice with it.
- **Only for a consent version whose notice says it** (`contactInTelegram`, `consentText.js`). A page opened before the release sends no
  version (`Not recorded`): its message is titled `CHECK IN GOOGLE SHEETS` and holds only what the earlier notice named, without the
  contact name, email, phone, messaging contact, notes or cargo. The row has everything: work that lead from the sheet.
- It goes to one channel, the lead group's. Only a channel id (`-100...`) is accepted, never a person or a group; one id in both
  variables announces no logistics lead rather than put its customers in the agricultural channel.
- `node --env-file=<file> scripts/check-inquiry-sheet.mjs --telegram-check` reads, without sending anything, whether each channel
  is private, has the right title and no discussion group, lets the bot post, and how many members it has. Members see every
  customer in it, also the past ones: remove a person who leaves Sales from the channel, not only from the sheet.
- Nothing of a message is logged: a failure logs the reference and the status only.

Values come from the customer: line breaks, control and text-direction characters become spaces, so none can pass for another
line, and a link in the notes is the customer's, not HMV's. Telegram takes 4,096 characters: a longer message has its notes cut
first (then the requirements), marked `… (full text in Google Sheets)`; the contact details are never cut.

Campaign tags are stored as the campaign wrote them, in any script (up to 200 characters; a longer one ends in `…`). A
tag with an email address anywhere in it is dropped whole, from the sheet, `Raw Payload` and Telegram alike. The CMS contract takes ASCII tags only: `cmsPayload` leaves any other out and logs it.

**When it is sent.** Once, after the row is confirmed, by the delivery that wrote it. Never for a conflict or a delivery that
failed. A retry of a stored key sends nothing either, with one exception: the same server instance knows that it wrote the row and
could not go on to announce it (the answers were lost), and announces it then, once. Any other instance cannot know, so it does not
send: it logs `already stored as <reference>, no second notification` and the message is checked by hand (below). It waits at most 3 s (inside the browser's 15 s: Sheets 10 s
at most, so 13 s together). Within those 3 s it tries **once more only when the message certainly was not posted** and waiting may help: Telegram
answered `429` and names a wait that still fits, or was never reached (its name not found, no connection). It **never repeats after an
ambiguous answer** (a timeout, a cut connection, a 5xx: the message may be in the channel, and would be there twice). **A Telegram failure
never changes the inquiry**: the lead stays stored, the buyer sees success, nothing is written again; it is logged as
`Telegram notification for <reference> not sent (<status or cause>)` when it certainly was not posted (a 4xx, Telegram not reached), or
`… not confirmed (<status or cause>)` when nobody knows, never with the token or lead data.

**Not exactly-once, not durable.** There is no queue or outbox, so:

- *Missed*: Telegram down or slow, a wrong chat id, the bot removed from a channel, or the function ending after the
  row was stored. The lead is in the sheet and was not announced; nothing replays it. Watch the logs for `not sent`, `not confirmed`
  and `no second notification` (a Vercel log alert), and compare the sheet with the channel (below).
- *A simultaneous double submit* (above) can leave two rows and sends one message, for the first row, which is the reference both
  buyers were shown. If Sales sorts the tab in that same second, it can be none or two.
- A message Telegram accepted but whose answer was lost is logged as `not confirmed` and **not** repeated.
- A lead that went to the n8n webhook (`sheets+webhook`, Sheets certainly failed) is **not** announced here.

**A lead without a message. Reconciliation: the sheet decides.** It never depends on the customer sending again. With a log line: take its `<reference>`, find it in the `Reference` column of the two
sheets and work the lead from its row. Without access to the logs, once each working day: in each sheet filter `Received At` to
the days since the last check and look each `Reference` up in the lead group's channel (Telegram's search finds it). A row
without a message was not announced: assign it from the sheet. Nothing is sent again and no row is changed or added.

| Lead group | Sheet | Channel | Look up |
| --- | --- | --- | --- |
| Agricultural | `HMV Inbound Leads` | *HMV Agricultural Leads* | `HMV-2026-XXXXXX` in the channel's search |
| Logistics | `HMV - Consol VN Cambodia Leads` | *HMV Logistics Leads* | the same |

1. Filter `Received At` to the period and leave out `Record Type` = `TEST`. Take each `Reference` whose `Status` is still blank.
2. Search it in that group's channel only. Found: nothing to do. Not found: put a name in `Owner` and the first status in `Status`, and
   contact the customer from the row. Do not ask them to fill in the form again, and do not post the message by hand with their details.
3. The same `Idempotency Key` in two rows: work the first one, mark the other `DUPLICATE of <Reference>` ("Reconciling duplicates").

**In Vercel Logs** (someone with access to the project): the project → *Logs* → *Environment* `production`, *Timeline* the period,
then search the message text for `Telegram notification`, and for `no second notification`. Each line names the lead's `Reference` and the cause: `401` wrong token,
`400` wrong channel id, `403` the bot was removed or may not post, `429` too many messages, `ENOTFOUND`/`ECONNREFUSED` Telegram not reached,
`TimeoutError` no answer in 3 s (the message may have arrived: look in the channel first), `no channel configured` a missing channel id. Times are UTC. Vercel keeps
these logs for 1 hour on Hobby and 1 day on Pro (October 2026), so the comparison with the sheet above is the check that always works.
A lead that was **not** stored has no Reference: search for `not delivered`, which names the Idempotency Key and the cause.

These are the application's own lines, and they hold no customer data (tested). Vercel's platform records more by itself about every
request: the IP address and the location derived from it, the path with its query string (campaign tags), the browser and the
referring page. Never say that Vercel holds nothing about visitors.

Missing, disabled or malformed configuration sends nothing and never breaks delivery: `TELEGRAM_NOTIFICATIONS_ENABLED=true`
with a missing or malformed token or leads chat id logs one warning at start (no values) and sends nothing; a missing
Consol chat id means only logistics leads are not announced, each one logged as `not sent`. With notifications switched off nothing
is logged.

### Notification channel: Telegram only

Telegram is the **sole automated Sales notification channel**. The site sends no email for a lead: no SMTP, Resend,
SendGrid, Nodemailer or other email service is used or needed, and **no Google Sheets notification rule is required**
(do not set one up; it would be a second, unverified channel). Nothing about email is part of the deployment
requirements or the verification.

What stays: the buyer's email address is still a field of the inquiry, stored in the lead sheet; the manual email contact
options and the email draft the buyer is offered when delivery fails (a draft the buyer sends from their own mail
application) are unchanged; and Sales contacts buyers by email by hand as before.

### Credentials and access

Server-side variables only, never `NEXT_PUBLIC_*`, never in the repository:

| Variable | Value |
| --- | --- |
| `GOOGLE_SHEETS_CLIENT_EMAIL` | The service account's `client_email` |
| `GOOGLE_SHEETS_PRIVATE_KEY` | Its `private_key` (PEM; Vercel keeps it with a literal `\n` for line breaks, which is accepted) |
| `GOOGLE_SHEETS_LEADS_ID` / `_TAB` | Id (from the sheet's URL) and tab name of `HMV Inbound Leads` |
| `GOOGLE_SHEETS_CONSOL_ID` / `_TAB` | The same for `HMV - Consol VN Cambodia Leads` (without it every logistics lead is refused, sourcing requests included) |
| `TELEGRAM_*` | See *Telegram notifications*; the bot token is as confidential as the Google key |

The service account is dedicated to this site, has **no Google Cloud roles at all** (it needs none to use the Sheets API
on sheets shared with it: do not grant it Editor or any project role), and has access to exactly the two spreadsheets,
as Editor on each. A leaked key can then read and edit those two sheets and nothing else; rotate by creating a new key
and deleting the old one.

### Owner setup, step by step

**A. Google Cloud and the sheets**

1. **Google Cloud project.** console.cloud.google.com → project picker → *New project* → name `hmv-lead-delivery` (the
   Google account that owns the sheets, or the company's organisation).
2. **Enable the API.** *APIs & Services → Library → Google Sheets API → Enable*.
3. **Service account.** *IAM & Admin → Service accounts → Create service account*, name `hmv-sheets-writer`. At
   *Grant this service account access to project* choose **nothing** (skip the role step). Open it → *Keys → Add key →
   Create new key → JSON*. Keep the downloaded file **outside the repository** (e.g. `D:\HMV_global\private-briefs\`),
   never in email or chat. If the organisation blocks key creation (policy `iam.disableServiceAccountKeyCreation`),
   an organisation admin must allow it for this project.
4. **Share the sheets.** Open `HMV Inbound Leads` → *Share* → add the service account's `client_email` (looks like
   `hmv-sheets-writer@hmv-lead-delivery.iam.gserviceaccount.com`) as **Editor**, untick *Notify people*. Repeat for
   `HMV - Consol VN Cambodia Leads`. Existing sharing stays as it is: Sales keeps its access and the sheets stay
   restricted (not "anyone with the link"; the Telegram link only opens for people who already have access). Then make
   **test copies** of both (*File → Make a copy*) and share those with the service account too.
5. **Headers.** In each sheet's first row (starting in A1), add any missing required header from the table above, to
   the right of the existing columns. Add `Idempotency Key` and `Raw Payload` if they do not exist (n8n kept its
   deduplication in its own table). Do not reorder or delete existing columns, and keep the sales-management columns.

**B. Telegram**

6. **The bot.** In Telegram open **@BotFather** → `/newbot` → a name (`HMV Lead Alerts`) and a username ending in `bot`.
   BotFather replies with the **token**: treat it as a password (not in chat, email or the repository). Optional:
   `/setprivacy` is irrelevant for channels; `/setjoingroups` → *Disable* so nobody adds the bot elsewhere.
7. **Two private channels.** *New channel* → **HMV Agricultural Leads**, type **Private**; and **HMV Logistics Leads**,
   Private. In each: *Administrators → Add administrator* → your bot, with only *Post messages* enabled. Add the sales
   people who should see leads as subscribers (invite link or by contact); no one else.
8. **The channel ids, without exposing the token.** Put only the token in the local env file (step 9), post one message
   in each channel (for example "hello"), then run
   `node --env-file=D:\HMV_global\private-briefs\sheets-test.env scripts/check-inquiry-sheet.mjs --telegram-chats`.
   It prints each channel the bot has seen as `-100...  <title>`: those numbers are the chat ids. (Do not open the
   `getUpdates` URL in a browser or paste it anywhere: the token is in the address.) If it lists nothing, the bot is
   not an administrator of the channel yet or nothing was posted since.

**C. Local environment file and checks**

9. **Local environment file** outside the repository, e.g. `D:\HMV_global\private-briefs\sheets-test.env`, with the **test
   copies**' ids and tab names (a sheet id is the part of its URL between `/d/` and `/edit`), the key from the JSON file
   (the `private_key` value with its line breaks written as `\n`) and the Telegram values:
   ```
   GOOGLE_SHEETS_CLIENT_EMAIL=hmv-sheets-writer@hmv-lead-delivery.iam.gserviceaccount.com
   GOOGLE_SHEETS_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   GOOGLE_SHEETS_LEADS_ID=<id of the Inbound Leads TEST copy>
   GOOGLE_SHEETS_LEADS_TAB=<tab name>
   GOOGLE_SHEETS_CONSOL_ID=<id of the Consol TEST copy>
   GOOGLE_SHEETS_CONSOL_TAB=<tab name>
   TELEGRAM_NOTIFICATIONS_ENABLED=true
   TELEGRAM_BOT_TOKEN=<token from BotFather>
   TELEGRAM_LEADS_CHAT_ID=<-100... of HMV Agricultural Leads>
   TELEGRAM_CONSOL_CHAT_ID=<-100... of HMV Logistics Leads>
   ```
10. **Check the headers of the real sheets.** From the repository folder:
    `node --env-file=D:\HMV_global\private-briefs\sheets-test.env scripts/check-inquiry-sheet.mjs` (read only). Fix every
    `missing_required`. Then run the same command with the env file pointing at the **live** sheets' ids (a second file)
    and check the headers there too: the adapter writes to the sheets' own column names, so this is the proof that the
    existing sheets are compatible. Send the output (`left_blank` and `missing_required`, no lead data) if a column has
    another name, and the mapping is adjusted.
11. **Verify against the test sheets.** `... scripts/check-inquiry-sheet.mjs --send-test` writes labelled TEST inquiries
    to both test copies and reads back what each stored. **Every line must say PASS** (row stored once; Reference
    matches; phone with its leading zero is text; `=1+1` stays text; retry returns the stored reference and adds no row;
    the same key with another payload is a conflict; two simultaneous deliveries both succeed with every row intact;
    the other sheet received nothing). Then `... --duplicates` (read only) and `... --telegram-test`: one TEST message
    must arrive in **each** channel, the right one; before it, `... --telegram-check` must say PASS for both. Delete the TEST rows.

**D. Vercel and cutover**

12. **Preview.** Project → Settings → Environment Variables, **Sensitive**, environment **Preview** only: the `GOOGLE_SHEETS_*`
    and `TELEGRAM_*` variables with the **test copies**' ids and the channel ids, and `INQUIRY_DELIVERY=sheets`.
    Redeploy the preview, submit from it a Trade Desk inquiry, a Quick RFQ (the home page strip) and a route assessment:
    each row must land in the right test copy (the agricultural ones in the Inbound Leads copy, the assessment in the
    Consol copy), with the `Reference` the page showed, the phone's leading zero, and the attribution columns; one
    message per lead in the right channel; a retry (the same submission again from the failed-state button, or a
    double click) adds no row and no message.
13. **Production variables.** Environment **Production**: the same variables with the **live** sheets' ids and tabs and the
    channel ids. Leave `INQUIRY_DELIVERY` unchanged for now.
14. **Production cutover.** If n8n has expired, set `INQUIRY_DELIVERY=sheets` (**not** `sheets+webhook`: an expired n8n is not
    a fallback). While n8n still works you may use `sheets+webhook` first. **Redeploy** (a variable change reaches new
    deployments only). Submit one inquiry from the live site with an address you own, for each of the three forms: check
    the live sheet's row, the reference, the phone, the attribution, and the Telegram message in the right channel. Mark the test rows (do not delete other rows). Keep an eye on the logs for
    `not delivered`, `not sent`, and `reconcile by Idempotency Key`. Rate limiting (below) still applies: each valid
    request is a sheet row and a message.

Rollback: set `INQUIRY_DELIVERY=webhook` and redeploy, only while the n8n webhook is operational. Turn the messages off
with `TELEGRAM_NOTIFICATIONS_ENABLED=false` and a redeploy; leads are unaffected.

## Earlier: the n8n webhook

Production uses `INQUIRY_DELIVERY=sheets`. With `INQUIRY_DELIVERY=webhook`, the earlier path, the destination is the n8n
webhook. Per request (8 s timeout): a
`POST` of the record as JSON, with

| Header | Value |
| --- | --- |
| `idempotency-key` | The submission's key (a UUID; reused when the buyer retries the same submission). **Only here**: the JSON body has no idempotency key field. |
| `x-hmv-signature` | `sha256=` + lower-case hex `HMAC-SHA256(INQUIRY_WEBHOOK_SECRET, <exact body>)`, when the secret is set |

Any non-2xx answer or a timeout is a 502 for the buyer (retry and email draft); a 2xx is a 201 with the site's
reference `HMV-YYYY-XXXXXX`, the `reference` of the record sent in that attempt (the webhook's answer body is not read).

**Known limitation of the shared webhook contract: the reference is not stable across retries.** n8n deduplicates on
the `idempotency-key` header, never on `reference`, and each attempt that reaches the webhook carries a newly drawn
reference. Only a retry handled by the same server instance while that instance still caches the key's accepted result
gets the first answer without sending again. A retry is sent again, with a new reference, when:

- it is handled by another server instance;
- the earlier attempt failed (a non-2xx answer or the 8 s timeout): a failed result is removed from the cache at once.
  The webhook may nevertheless have stored that attempt's lead (a timeout after n8n wrote it), so the buyer can be shown
  a failure, and offered the email draft, for a lead that already exists;
- the cached result is gone before its 15 minutes: an instance keeps at most 500 keys and drops the oldest, and loses
  them all when it is recycled.

n8n then keeps the first record for the key, and the reference shown to the buyer (that of the attempt that got a 201)
can differ from the stored lead's: the `idempotency-key` (with the contact) is what ties the lead to the submission.
This applies to commodity inquiries and route assessments alike. A stable reference (the webhook answering with the
stored one and the adapter using it, or a reference derived from the key) changes the shared contract and the
production Trade Desk path, so it is left to a separate change.

Commodity inquiries (`/api/inquiry`) and Vietnam–Cambodia route assessments (`/api/route-assessment`) share **only
this transport**: the same webhook URL, signature and idempotency header. n8n separates them after receipt, and each
goes to its own sales pipeline and data store:

| n8n Switch | Workflow | Leads | Deduplication |
| --- | --- | --- | --- |
| `body.service.id === "vietnam-cambodia-consolidation"` | Consol | Google Sheet `HMV - Consol VN Cambodia Leads` | n8n Data Table `HMV Consol Lead Keys` |
| default / fallback | Agricultural Trade | Google Sheet `HMV Inbound Leads` | the agricultural idempotency table |

A Trade Desk record has no `service` key, so a commodity inquiry always takes the default branch. The two sheets are
separate pipelines: Consol leads never enter `HMV Inbound Leads`, and commodity inquiries never enter the Consol sheet.
No other public webhook and no other Vercel variable exist for route assessments.

## CMS protocol (optional, future destination)

Not used in Production. Kept for the CMS as a future system of record, with `INQUIRY_DELIVERY=cms`. Per request
(8 s timeout):

| Header | Value |
| --- | --- |
| `Idempotency-Key` | The Trade Desk's per-inquiry key (a UUID; reused when the buyer retries the same inquiry) |
| `X-HMV-Timestamp` | Unix seconds |
| `X-HMV-Signature` | lower-case hex `HMAC-SHA256(CMS_INQUIRY_SECRET, "<timestamp>.<idempotency key>.<bodySha256>")` |

`bodySha256` is the lower-case hex SHA-256 of the exact body string sent. The adapter serializes the payload **once**
and uses that same string for the hash and as the fetch body; the CMS hashes the raw bytes it receives (never
re-serialized JSON). Headers captured in transit therefore cannot be replayed with a different body within the
300-second window: the CMS answers 401.

No contact data is in the headers. The body (`cmsPayload` in `adapters.js`) carries controlled ids (product — always present — origin,
unit, application, transport, requirement options), the contact, `source` (landing path, referrer **origin**, UTM)
and `consentAt`. Empty fields are left out: the Trade Desk asks no origin, so none is sent and none is assumed (an
origin sent explicitly must be one the product is offered from, or the inquiry is refused). The honeypot field is never
sent: a filled honeypot is answered as accepted and not delivered.

Shared test vector (asserted in this repo's `tests/unit/next/inquiry/service.test.js` and the CMS's
`backend/src/modules/trade-inquiries/trade-inquiries.spec.ts`):

```
secret          hmv-shared-test-vector-secret-0123456789abcdef
timestamp       1767225600
idempotencyKey  0f3b6d2e-1c4a-4e8b-9a77-2f1d3c4b5a69
body            {"locale":"en","productId":"dried-cassava-chips","origin":"vietnam","destination":"Singapore","volume":{"amount":"5000","unit":"mt_month"},"application":"bioethanol","transport":"sea_fcl","requirements":{},"contact":{"company":"Example Co","email":"buyer@example.com"},"consentAt":"2026-01-01T00:00:00.000Z"}
bodySha256      20fe22d201ffaf572bf56b405b8e5695a6e8f270f1312238c40cc078e7431d9c
signature       37a0452e58562fb1d41ff58ad73f4cc362cd6586e529d2b958476a905d5f4d91
```

(`body` is the exact string, without a trailing newline. It is a valid product-led inquiry: `cmsPayload` produces it
for that brief without page context, and the CMS accepts it.)

| CMS answer | `/api/inquiry` | Buyer sees |
| --- | --- | --- |
| 201 `{reference}` | 201 `{reference}` | "Sent to the HMV commercial team" with the **CMS** reference `HMV-YYYY-XXXXXX` |
| 200 `{reference, duplicate:true}` (same key again) | 201 `{reference}` | The same reference; nothing new is created or emailed |
| 400 / 401 (incl. a body changed after signing) / 503 / timeout / no reference | 502 | "Could not be sent", answers kept, **Try again** (same key) and **Prepare an email instead** |

Submission rules (browser and `/api/inquiry`):

- The browser waits at most 15 s for `/api/inquiry` (`AbortController` in `src/next/inquiry-client.js`), then shows the
  retry and email draft with the buyer's answers kept.
- One idempotency key per exact inquiry: an exact retry reuses it; any changed requirement or contact value gets a new key
  (`src/features/trade-desk/fingerprint.js`). The server keeps each key's content fingerprint and answers **409** to a
  key reused with other content, never the first inquiry's reference.
- Every contact validation error, the browser's or the server's, is shown at its field in the contact card; an
  amount the inquiry would refuse is pointed out where the buyer typed it.
- A response for a conversation that is no longer on screen (a new one was started) changes nothing; an acceptance
  that arrives while the desk is closed is shown on the next open, until the buyer starts a new inquiry.
- The body is read with a 20 000-byte limit: a larger `Content-Length` is refused unread, a chunked body is cut off at
  the limit (413).
- The webhook adapter sends the inquiry's idempotency key as `idempotency-key` (stable across retries; the record's
  reference is drawn anew for each attempt), so the destination can deduplicate on the key, never on the reference
  (see *Known limitation* above).

Only a 201 from `/api/inquiry` shows the sent state and emits `generate_lead`. Failures are logged with the idempotency
key and the CMS status/error code only, never contact details.

The product and requirement keys must match the CMS contract (`CMS_HMV/backend/src/modules/trade-inquiries/inquiry-contract.ts`
mirrors `src/features/trade-desk/rules.js`). Changing products or requirement keys here needs the same change there,
or the CMS answers 400 and buyers get the failure state.

## Loading

`SiteShell` mounts `TradeDeskHost` (small): it records the visit context (landing page, referrer, UTM in
`sessionStorage`), listens for `openTradeDesk()`, counts `trade_desk_open`, and loads the desk with `React.lazy` on the
first open. The first open is kept while the code loads (a "Opening HMV Trade Desk…" status shows meanwhile), with its
product. Measured on `next build` (initial `<script>` chunks of the page):

| Route | Before (desk eager, support chat) | After (desk lazy, no chat) |
| --- | --- | --- |
| `/` | 843.9 KB raw / 272.6 KB gzip | 771.8 KB raw / 249.0 KB gzip |
| `/products/passion-fruit` | 835.4 / 268.9 | 763.1 / 245.2 |
| Trade Desk chunk (on first open) | in initial JS | 47.7 KB raw / 16.4 KB gzip |

## The Quick RFQ (fast lane)

The Quick RFQ (`#initiate-trade` on `/ecosystem/agri-trade` and in the catalogue, also on the product pages and the
Contact page) is a second front end to this same pipeline, for a buyer who already knows what they need: step 1 product, destination, volume; step 2 company, work email and consent (name, phone and notes are
optional, folded away). It posts the **same** inquiry to the **same** `POST /api/inquiry`: the same validation (so the
work email stays required: WhatsApp-only submission would be an inquiry-contract change), the same idempotency key
rules (`src/features/trade-desk/submission.js`), the same honeypot and visit context, the same adapter and webhook. A
Quick RFQ record is the record of a ready Trade Desk inquiry (`origin`, `application`, `transport` and `requirements`
empty, nothing inferred). The record does not say which lane it came from (both carry only the visit context); the lane
is in analytics, the `generate_lead` event's `source: 'quick_rfq'`. Marking it in the sheet would be a contract change,
left for a follow-up. It shows the reference only after a 201; on a failed send it
keeps the details, offers "Try again" and, only then, the email draft. "Need guidance?" opens the Trade Desk with the
product, destination and volume already given.

## After sending: optional follow-up

The sent state can offer links for the buyer to continue, if configured at build time:

| Variable | Example | Shown |
| --- | --- | --- |
| `NEXT_PUBLIC_HMV_WHATSAPP` | `+84 9xx xxx xxx` (international number) | EN first; VI second |
| `NEXT_PUBLIC_HMV_ZALO_URL` | `https://zalo.me/<number or OA path>` | VI only, first |
| `NEXT_PUBLIC_HMV_SALES_EMAIL` | `sales@…` | Both, last |

An unset or malformed value hides that link. The links carry a fixed message with the reference and product name
only, e.g. `Hello HMV, I submitted inquiry HMV-2026-7KQ4XM regarding Dried cassava chips.` — never the buyer's email,
phone, company or free text. Nothing is sent automatically; there is no WhatsApp or Zalo API integration.

## Privacy

`/privacy` and `/vi/privacy` describe what the Trade Desk collects and where it goes; the consent checkbox links them.
They name no privacy mailbox (requests go through the Contact page) and claim no legal certification. Business/legal
review before launch.

## Sourcing requests and Record Type

**Sourcing requests (products outside the catalogue).** `POST /api/inquiry` takes two kinds of inquiry. A catalogue
inquiry is unchanged (`product` is a catalogue id; a request without `kind` is one). A sourcing request has
`kind: "non-catalog"`, no `product`, `sourcing: { description (3–300 characters), category }` (one of
`SOURCING_CATEGORIES`, src/features/trade-desk/rules.js), a required `destination` and an optional `volume`. An unknown
product is a 400 on `product`: it never becomes a sourcing request. It is always reviewed by hand (never the quotation
route) and nothing in the answer confirms supply, price or availability. Delivery:

| Destination | Sourcing request |
| --- | --- |
| `sheets` | One row in the logistics (Consol) sheet: `Service` = `Supplier Discovery`, `Cargo` = the buyer's description (written RAW: text, never a formula), `Product` = `Not in catalogue: <description>` if the sheet has that column, `Inquiry Kind` = `Non-catalog`, `Sourcing Category` = the group's English name |
| `sheets+webhook` | The sheet only: it never falls back to the webhook (n8n routes on the catalogue product) |
| `webhook`, `cms` | **503 before anything is sent**: no row, no reference, no mislabelled product. The CMS contract names a catalogue product; it takes sourcing requests once it has `kind`, a nullable `productId`, the description and the group |

Telegram announces a sourcing request in the logistics channel with its description, group and contact. Analytics carry `product: "non-catalog"` and the group's id, never the description.

**Record Type (`PRODUCTION` / `TEST`), decided by the server only** (src/next/inquiry/record-type.js). A request cannot
set it (a `recordType` in the body is dropped).

| Where | Record Type |
| --- | --- |
| Vercel Preview / any non-Production deployment (`VERCEL_ENV` ≠ `production`) | none: it delivers nowhere (503), whatever variables it has (`deliveryAdapterFromEnv`) |
| Production | `PRODUCTION`, unless the browser has a **test session** |
| Outside Vercel (local, the E2E build) | `PRODUCTION` (delivery is the local `log` adapter) |

A TEST record fills `Record Type` = `TEST` (add the header to both sheets), its Telegram message starts with
`TEST — not a lead —`, and the response carries `test: true`, so the page sends no `generate_lead`. Sales reports count
`Record Type = PRODUCTION` only.

### Production smoke test

1. Vercel (Production, server-only): `INQUIRY_TEST_SECRET` = a random string of 32+ characters (e.g.
   `openssl rand -hex 32`). Redeploy. Without it, the test session URL does not exist (404). Never share it in chat.
2. In the browser used for the test, open `https://www.hmv-global.com/api/test-session`: the browser asks for a user
   name (anything) and a password (the secret). The answer says the test session is active for two hours: a signed,
   HttpOnly cookie that only the server can produce.
3. Send each form with labelled test data: company `HMV TEST – release check`, an HMV-controlled role mailbox (never a
   person's own address), destination `TEST - ignore`, no real names or numbers. Forms: Trade Desk (a catalogue
   product, and "My product is not in this list"), the Quick RFQ, the Contact page's logistics lane, the route assessment.
4. Check: each row in the right sheet with `Record Type` = `TEST` and the reference the page showed; the Telegram messages
   start with `TEST — not a lead —` (the sourcing one in the logistics channel); `--duplicates` lists none.
5. Open `https://www.hmv-global.com/api/test-session?end` to end the session.

## Rate limiting

**Edge rate limiting on every POST endpoint is required while delivery is on, whatever the adapter.** Without it, any
caller can send valid requests with fresh idempotency keys, and each one is a write at the destination (a sheet row
and a Telegram message today). The rule is the owner's Vercel setting: the code does not create or change it. One rule is enough (the
Hobby plan allows one): Vercel → the project → *Firewall* → *Configure* → *New Rule*

| Setting | Value |
| --- | --- |
| Name | `Inquiry endpoints` |
| If | *Request Path* is any of `/api/inquiry`, `/api/route-assessment`, `/api/logistics-inquiry`, `/api/commerce-cargo`, `/api/gift-parcel`, `/api/parcel-status`, `/api/agri-import`, `/api/test-session` |
| Then | *Rate Limit*, *Fixed Window*, 60 seconds, 10 requests, key *IP Address*, action *Too Many Requests (429)* |

`/api/gift-parcel` and `/api/agri-import` were added on 2026-12-31: **a rule made before then must be edited before either is opened** ("Intakes
behind a switch"); `/api/parcel-status` with R5.2, before it is deployed. Never `/api/gift-lanes`: every open gift page asks it twice a minute, an open homepage in season once a minute, and a family or an office shares one address.

*Publish* applies it to production. A buyer sends one request per press of the button and the whole smoke test nine (six forms; opening
the test session, two; ending it), so neither meets it; nothing else of the site is under these paths. A form takes a 429 as "could not be sent":
the answers stay and **Try again** sends the same key (`tests/next/quick-rfq.spec.js`). The request never reached the server, so
nothing was stored. Vercel counts per region, so the rule slows abuse and does not end it. 
The site also refuses the eleventh request of one address in a minute on its own (`src/next/inquiry/http.js`, on Vercel only). It counts per server
instance, and instances do not share memory: it is a second line for the day the rule is missing or misses a path, never a reason to leave the rule out.

## Before switching delivery to the CMS

Production delivery stays on `sheets`, the official flow; the CMS is not deployed. A switch would need every item below:

1. CMS deployed with HTTPS and `TRADE_INQUIRY_INGEST_ENABLED=true`.
2. Vercel (Production): `INQUIRY_DELIVERY=cms`, `CMS_INQUIRY_URL`, `CMS_INQUIRY_SECRET` (server-only).
3. Optional `NEXT_PUBLIC_HMV_*` channels (then redeploy: they are inlined at build).
4. A test inquiry on a preview deployment, seen in the CMS Sales Inbox with the same reference the buyer saw.
5. Route assessments: the CMS contract supports logistics-service inquiries, **and** `createRouteAssessmentService`
   (`src/next/inquiry/route-assessment.js`), which deliberately refuses the CMS adapter today, is changed to send them
   to it; a valid assessment is verified to reach the CMS and return 201. Until both are in place the CMS adapter
   refuses route assessments (503) and they must stay on `sheets`, so switching to `cms` would stop
   Vietnam–Cambodia leads.

## General logistics inquiries (Contact page)

The Contact page's Logistics Solutions lane posts to `POST /api/logistics-inquiry` (`app/api/logistics-inquiry/route.ts`): the
same HTTP handling, validation primitives, idempotency, delivery adapter and Telegram notifier as the route assessment, with
the server's own service `{ id: "general-logistics-inquiry", name: "General Logistics Inquiry" }` (a request naming another
service, including the consolidation's, is refused with a 400 on `service`; `/api/route-assessment` refuses this one). No origin or
destination country is assumed. **Delivery modes: only `INQUIRY_DELIVERY=sheets` (production) and, outside production, the local `log` mode carry this endpoint (`logisticsAdapterFromEnv`, `src/next/inquiry/route-assessment.js`). `webhook`, `sheets+webhook` and `cms` — or any other or missing value — answer 503 and nothing is sent anywhere (fail closed): the retired n8n workflow routes by `service.id === "vietnam-cambodia-consolidation"` and would put a `general-logistics-inquiry` record into the agricultural pipeline, and the CMS contract takes commodity inquiries only. The decision reads the configured mode, not the adapter's name, because the `sheets+webhook` failover adapter is also named `sheets`. `/api/inquiry` and `/api/route-assessment` keep every mode. n8n is neither reconnected nor modified.** In the sheet it is a row of the **same logistics (Consol) sheet** — no new spreadsheet, tab,
column or Telegram channel — with `Service` = `General Logistics Inquiry`, followed by the service needed and the market the customer chose
(`General Logistics Inquiry · Ocean freight · United States`; the lists are in `src/data/logistics/freight.js`, both optional at the endpoint;
the service needed is also `Transport`, which Telegram shows). They are the customer's answers and route nothing; the service needed, checked against the list by the server, also decides `Service Category` and `Inquiry Type` (the consolidation's rows say
`Vietnam–Cambodia Consolidation`), the same columns (Origin, Destination, Cargo, Volume, Frequency, attribution, Raw Payload)
and the logistics Telegram channel. Tests: `tests/unit/next/inquiry/sheets.test.js`, `route.test.js`. The sheet keeps its current name.

## Intakes behind a switch

Two intakes wait for their variable: gift parcels of individuals (`POST /api/gift-parcel`) and HMV Global AgriTrade's imports
(`POST /api/agri-import`). `src/next/inquiry/intake.js` decides, on the server only, never from the address or the browser. Each has its
own variable, `GIFT_PARCEL_INTAKE` and `AGRI_IMPORT_INTAKE`. The question about a parcel (`POST /api/parcel-status`) follows
`GIFT_PARCEL_INTAKE`, whose customers ask it, unless `PARCEL_STATUS_INTAKE` says otherwise (`off` stops it alone, `on` keeps it while gifts are paused):

| Value | Who can send |
| --- | --- |
| `on` | Customers, and only while the page of the intake is published (`PAGES`, `src/i18n/routes.js`) |
| `test` | Only a browser with a test session (above); its records are `TEST`. The page and Contact stay as they are when it is off |
| anything else, or nothing | Nobody |

What a visitor meets in each state:

| State | Page | Form | Contact, navigation, sitemap | Endpoint |
| --- | --- | --- | --- | --- |
| Not published | 404 | none | no link | 503 |
| Published, intake off (introduction) | shown; what to prepare, a text to copy | none | in the sitemap; Contact links to the gift page; a request goes through Contact | 503 |
| Published, intake `on` | shown | shown | Contact links to it | takes requests |
| Intake `test` | as it is when off | none | as when off | takes test sessions only, 503 to everyone else |
| Paused: the variable removed | as published, without its form | none | as when off | 503, an open tab included |

An intake also needs `INQUIRY_DELIVERY=sheets` (or `log` outside production) with the sheet of its lead group; otherwise it stays off.
Off, nothing is stored or announced. A changed variable needs a new deployment (the Contact and import pages are rendered at build time).
On a Vercel Preview both are always off, `test` included, whatever variables it was given; its trial form works out on the visitor's device
what would be recorded and sends nothing. Vercel Production never shows an unpublished page, whatever `SITE_INDEXABLE` says. Records are
classified from the validated contract only, by `classification.js`. A new market of the imports is a new entry of its `IMPORTS`; until
then its records are `Manual Review`.

Before switching one `on`: the consent and privacy wording of that intake approved, its path in the rate limiting rule (above), someone named
who compares the sheet with the channel every day, and one TEST record checked in the right sheet and channel. **The sheet is the list of
leads; a message is only a notice.** A row can be without one: the log then names its Reference (`not sent`, `not confirmed`, `no second
notification`), and it is a lead like any other. The TEST record:

1. Set the intake's variable to `test` and `INQUIRY_TEST_SECRET` as in "Production smoke test"; deploy.
2. On a computer: `node scripts/send-test-lead.mjs gift https://www.hmv-global.com` (or `gift-advice`, a lane without a schedule; `gift-request` and `gift-route`, the short form to the U.S. and to New Zealand, a country without a lane; `parcel-status`; `import-buyer`; `import-supplier`) prints the request,
   with made-up details, and sends nothing. With `--send`, and the secret in the `INQUIRY_TEST_SECRET` of that terminal, it opens a test
   session and sends one TEST record; without a test session it sends nothing. The answer is the reference.
3. Check the row (`Record Type` = `TEST`, `Lead Group`, `Brand`, `Service Category`, `Inquiry Type`) and the Telegram message, which starts with
   `TEST — not a lead —`. Send it again with the same key (`--key`): the same reference, no second row, no second message.
4. Then `on`, or remove the variable.

### What a gift lane takes, and how to stop it

`src/data/logistics/giftSeason.js` says what HMV has confirmed for each lane, by whom and when; changing it needs a deployment. A lane has
two offers, and neither waits for the other: **for Tết** (`status: 'open'` with its `cutoff`, the last handover) and its **ordinary service**
(`yearRound: true`), which takes requests before, during and after the event. With `GIFT_LANES_TAB` set to the name of a tab of the logistics
sheet, operations can also **stop** a lane from that tab, without a deployment (`src/next/inquiry/laneBoard.js`):

| Lane | Status | Updated By | Updated At |
| --- | --- | --- | --- |
| US | full | (who) | 10/01/2027 08:00 |
| CA | open | (who) | 10/01/2027 08:00 |
| Japan | closed | | |
| Others | closed | | |
| TET | off | | |

| To do | In the tab, at once | In `giftSeason.js`, with a deployment |
| --- | --- | --- |
| No more room before Tết on one lane; advice, quotations and its confirmed ordinary service go on | `full`, with name and time | `status: 'full'` |
| **End the event early; every lane stays as it is** | a row `TET` with `off` (any word but `open`), no name needed; delete the row or write `open` to have it back | `SEASON.on: false` |
| Stop a lane in an emergency, everything on it | `closed`: the one word is enough | `status: 'closed'` |
| Stop requests to one other country | a row with its name or code, `closed` | not possible |
| **Stop requests to every country without a lane** (the nine featured ones have a lane: each is stopped by its own row) | a row `Others` (`Nước khác`), `closed` | `ELSEWHERE.on: false` |
| HMV can no longer be sure it supplies a lane: take requests, and look into the route before any word on a price or a schedule | `check` | `supplied: false` |
| Open a lane, or set its last handover | not possible | `status: 'open'`, `cutoff`, `updatedBy`, `updatedAt` |

**To put the tab in service** (read on Production alone, never on a Preview). The tab comes first and the variable last: with the variable set and no
tab, no header or no access, every country stops within a minute, on purpose.

1. In the logistics sheet (`GOOGLE_SHEETS_CONSOL_ID`), save the template below as a `.csv` file (UTF-8), then File → Import → Upload → **Insert new sheet(s)**. Never *Replace spreadsheet* or *Replace current sheet*: they
   overwrite the leads. Rename the new tab `Gift Lanes`. The service account that writes the leads already reads the whole file.
2. The tab has, in row 1, `Lane`, `Status`, `Updated By`, `Updated At`, and
   twelve rows with `open`. The last column, `Country`, is for people: the site does not read it. Give `Status` a drop-down (`open`, `full`, `check`, `closed`) and leave column A alone.
   The word `check` is understood from the deployment that brings parcels both ways (R5.3): an older one closes the lane on it, which is the safe side.
   `Updated By` and `Updated At` may stay empty while no schedule is confirmed (below).
3. In Vercel, `GIFT_LANES_TAB` = the tab's name, environment **Production** only; redeploy.
4. Open `https://www.hmv-global.com/api/gift-lanes` and read `lanesTab`, near the beginning: it must be `"on"`. Then write `closed` for one country, open the address again after a
   minute, see `"closed"` beside that one code only (under `lanes`), and write `open` again.

   | `lanesTab` | Meaning | What to do |
   | --- | --- | --- |
   | `"off"` | No tab is read: the variable is missing, or the deployment is older than it | step 3 |
   | `"on"` | The tab is read and every row is understood | nothing |
   | `"check"` | The tab is read, and a row with a word other than `open` has a name that is no country's (the country meant is **not** stopped; every country outside the nine is) or two countries' (`My`: both follow the word) | correct that row's `Lane` at once |
   | `"error"` | The tab cannot be read: nothing is taken for any country | the tab's name, its first row, the service account's access; or delete the variable and redeploy |
5. Going back: delete the variable and redeploy. `giftSeason.js` decides alone again.

The template (`tests/unit/next/inquiry/laneBoard.test.js` reads it from here):

```csv
Lane,Status,Updated By,Updated At,Country
US,open,,,Mỹ (United States)
GB,open,,,Anh (United Kingdom)
AU,open,,,Úc (Australia)
CA,open,,,Canada
KR,open,,,Hàn Quốc (South Korea)
JP,open,,,Nhật Bản (Japan)
SG,open,,,Singapore
DE,open,,,Đức (Germany)
FR,open,,,Pháp (France)
Malaysia,open,,,Malaysia (không phải Mỹ)
Others,open,,,Mọi nước không có dòng riêng
TET,open,,,Chiến dịch Tết (không phải nước)
```

- **The row `TET` is the event, not a lane** (`Tết`, `Event` and `Sự kiện` too). It takes the invitations, the clock and every word and picture of
  Tết off the site and changes no lane: one that is `closed` stays closed, an ordinary service that is confirmed goes on. Never write `full` over
  `closed` to hide the event. Without the row, `giftSeason.js` decides; the row cannot start an event that is over.
- **It only narrows.** `open` leaves what the site says. `full` ends the Tết offer; the customer is told that this parcel cannot leave before
  Tết and, only where HMV confirmed it, may choose the ordinary service or a list for after Tết (`waitlist`), with their own tick. `closed` stops
  **every** request of that lane. Once no lane is left for Tết, the invitations go too (homepage, gift page), whatever the clock says.
- **To stop, the word is enough. To go on, the row is signed**: a name and a time in Vietnam (`10/01/2027 08:00` or `2027-01-10 08:00`, with or
  without seconds). A time that does not exist (`07:75`), has anything after it (`08:30abc`, `08:30 PM`) or is still to come does not sign; one
  still to come counts when it comes. An unsigned `full` ends the Tết offer and holds back the ordinary service and the waiting list; questions are still taken.
- **`check` is between `open` and `closed`**: the lane's Tết offer and its ordinary service are held back, and the short gift request and a parcel of `/international-parcels` become route inquiries, as to a country without a lane
  (the gift page's longer form, item by item, still asks for advice or a quotation, with `SCHEDULE_NOT_CONFIRMED`). On such a country, and in the row `Others`, it changes nothing: HMV looks into the route there anyway.
- A country is written as people say it, in either language, or by its code: `US`, `USA`, `Mỹ`, `Hoa Kỳ`; `Japan`, `Nhật Bản`, `JP` (`src/data/logistics/destinations.js`).
  Two capital letters are always a country's code: `MY` is Malaysia, `US` the U.S.; `Mỹ`, with its accent, is the U.S. Only `My` or `my`, which can be either, stops both, and `lanesTab` says `check`. A row that stops something under a name nobody knows (`Jappan`)
  **does not stop the country it was meant for**: until it is corrected `lanesTab` says `check`, every country outside the nine is stopped, and the nine go back to advice and quotations, without a schedule. To stop one of them, correct the name. Any other word closes its lane; of two rows
  for one lane the stricter counts; a lane without a row is not confirmed. Every row of the tab counts, however far down.
- A request is judged by what the tab said at most 3 seconds before, on every server instance. An open gift page follows a last handover at its moment, and asks every 30 seconds
  (`GET /api/gift-lanes`) and shows the change within a minute, or as soon as its visitor comes back to the tab; the customers of the other
  lanes keep their work. An open homepage asks as soon as it works, every minute and whenever its visitor comes back to it, and names only
  the lanes that still invite; a lane's own cut-off needs no asking, it leaves by the clock. The copy kept for new visitors is made again when
  somebody opens it a minute or more after the last: until then its strip corrects itself as soon as the page works.
- While the tab cannot be read, its last answer stands for one minute. Then no lane and no other country takes anything and nobody is invited until it can be read
  again; a lane that was stopped is still shown as stopped. That minute is the longest a closing can take.
- Reading the tab uses the same Google quota as the inquiries (60 reads a minute): at most four a minute for the pages of one server instance,
  and at most one more for each request that is sent.
- The log says `gift lanes:` with each lane's word when it changes (`(not signed)` when it is not), and when the tab could not be read; never a name.
- To check: open `/api/gift-lanes` on the site. It shows the server's time, `lanesTab` and what the site says of each lane, nothing else. Once the page of parcels both ways is published, also `inboundTab`, with the same four words,
  for the tab of the lanes **to** Vietnam (`INBOUND_LANES_TAB`), and under `inbound` what the site says of those (`PARCEL_JOURNEY.md`, "Lanes"). The row `TET` of this tab ends the campaign for both directions.
- **Taking questions is not a confirmed schedule.** Under `lanes`, `"pending"` is a country HMV advises and quotes on, with no schedule confirmed: this is how all nine are today, and
  `open` in the tab changes nothing of it. `"season"`, with a `cutoff` under `terms`, is a schedule HMV confirmed in `giftSeason.js` **and** a signed row: from that day on, a row without
  `Updated By` and `Updated At` holds the schedule back (the country returns to `"pending"`), so sign the country's row when its schedule is published. `"closed"` takes nothing.
- **`full` is not a stop.** It ends the Tết offer of a country, which still takes requests for advice and quotations; on a country outside the nine it changes nothing. Only `closed` stops every request of that country. In the row `TET` any word but `open`
  stops, and in the row `Others` any but `open` and `check`: `full` there is the same as `closed`.
- The variable unset, nothing is read and `giftSeason.js` decides alone. On a Vercel Preview the tab is never read.

### A lane without a schedule: advice and quotations

A lane that is offered (`listed`) and not `closed` always answers a question, whatever else it takes: while its schedule waits for operations
(`pending`), once it is `full`, and after its last handover for Tết. The form asks whether the customer wants advice or a quotation, says that nothing
is booked, and the record says why no parcel was accepted: `SCHEDULE_NOT_CONFIRMED`, `FULL_BEFORE_TET` or `PAST_TET_HANDOVER` in `Notes`. HMV owes that
customer an answer, not a departure. `closed` stops this too.

### Every other country: a look into the route

The short request (`src/features/gift-parcels/request.js`, the same `POST /api/gift-parcel` with `form: 'request'`) takes any country or territory. The
nine featured destinations (the owner, 2027-01-01: US, GB, AU, CA, KR, JP, SG, DE, FR; `FEATURED` in `src/data/logistics/destinations.js`, a lane each in
`giftSeason.js`) get advice and quotations; every other one is a `Gift Parcel Route Inquiry` with `ROUTE_NOT_CONFIRMED` in `Notes`: HMV looks into the
route, then answers. Nothing is booked, and the site says so. The check of each item knows the published conditions of the U.S. and Canada alone (`CHECKED`
in `rules.js`): none of them is applied to another country, whose own customs page is linked (`src/data/logistics/expressDestinations.js`). "Somewhere
else" refuses the name of a country that is in the list, so a stopped one cannot be reached that way. These nine are parcel destinations and say nothing of
freight, whose markets are in `src/data/logistics/freight.js`.

### Where is my parcel

HMV has no source of tracking data the site may read, so `/parcel-status` shows no status: it takes a question for the logistics team, which answers by
hand after checking that the person may be told. The code goes to `Requirements` as `Tracking number or receipt code` or, when it has the form
`HMV-YYYY-XXXXXX`, as `Inquiry reference (not a tracking number)`. Its `Notes` begin with `STATUS REQUEST, NOT A SALES LEAD`: leave
`Service Category` = `Customer Support` out of every count of leads.

### Telling gift requests apart, and following them to revenue

The columns the sheet already has answer these; the optional ones (above) make them easier to filter.

| Question | Where |
| --- | --- |
| For Tết, ordinary, or waiting for after Tết | the first word of `Notes`, also in the Telegram message: `TET_2027`, `REGULAR`, `WAITLIST_AFTER_TET`; the same in `Service` |
| Advice or a quotation | `Notes`: `CONSULTATION` or `QUOTATION`; on a lane without a confirmed service also `Inquiry Type` |
| Who asks | `Notes`: `VN_SENDER` or `OVERSEAS_FAMILY` |
| Which country | `Destination`; `Notes`: `VN → JP` |
| Where on the site it began | `CTA Source`: `home_tet_event` (the red button), `home_tet_destination` (the country field), `home_tet_family` (the link for family abroad), `logistics_gifts`, `supply_chain_gifts`, `contact_gifts`, or `gift_page` for any other way in |
| Which campaign or site brought the visitor | `UTM Source`, `UTM Medium`, `UTM Campaign`, `Referrer`, `Landing Page`: never changed by the above |
| Freight, customs and transit instead | `Service Category`: not `International Gift Parcels` |

A link of the homepage's event that somebody shares keeps its `?from=home`: count a request as the homepage's when `CTA Source` begins with
`home_tet_` **and** `Landing Page` is `/` or `/vi`.

To follow a lane from requests to money: leave out `Record Type` = `TEST` and the rows marked `DUPLICATE of …`, group by `Destination` and
`CTA Source`, and count by `Status` as Sales fills it in. The sheet has no column for the later steps. **Proposed**, for HMV to add at the right end of
row 1 when Sales is ready to fill them by hand (the site never writes them, and an empty cell means "not known", never zero): `Qualified At`,
`Contacted At`, `Quotation Sent At`, `Converted At`, `Revenue (VND)`, `Gross Profit (VND)`. A date once, on the day it happened; money only from the
accounts, matched by `Reference`.

## Partnership assessments of HMV Global Commerce Network (fulfillment companies)

The form of `/ecosystem/commerce-network` (until 2026-12 `/logistics/commerce-cargo`, which redirects there) posts to `POST /api/commerce-cargo` (`app/api/commerce-cargo/route.ts`), service
`{ id: "commerce-cargo-assessment", name: "Commerce Cargo Assessment" }`. The program's customers are fulfillment companies;
their sellers stay theirs, and **HMV records no seller data**. The contract (`validateCommerceCargo`,
`src/features/route-assessment/validation.js`) therefore has **no free text**: SKUs and kilograms a month (whole numbers),
CBM a month (optional), the frequency, origin and main destination as fixed choices, and the partner's own business contact.
**Any other key — at the top of the request or in `contact` (a seller list, a description, notes) — is a 400
(`fields: ["unexpected"]`) before any delivery**; text where a number or a choice belongs is that field's 400. The record is
written by the server from those values only (`commerceCargoRecord`, `src/next/inquiry/route-assessment.js`), so the sheet's
Raw Payload and the Telegram message hold nothing else. Delivery modes, sheet and channel: those of the general logistics
inquiry (below) — a row of the logistics sheet with `Service` = `Commerce Cargo Assessment`. The general logistics inquiry
refuses this service, and this endpoint refuses that one. Tests: `tests/unit/features/route-assessment/validation.test.js`,
`tests/unit/next/inquiry/sheets.test.js`, `route.test.js`, `tests/next/ecosystem.spec.js`.

## Route assessments (Vietnam–Cambodia consolidation)

The form of `/logistics/vietnam-cambodia-consolidation` posts to `POST /api/route-assessment` (same origin, same JSON
handling, status codes and 20 000-byte limit as `/api/inquiry`: `src/next/inquiry/http.js`). Validation:
`src/features/route-assessment/validation.js` (origin, destination, cargo description and weight/CBM/volume required;
frequency and notes optional; the contact, consent, visit context, honeypot and idempotency key follow the Trade Desk's
rules). The commodity Trade Desk and `/api/inquiry` are unchanged.

Delivery goes through the adapter `INQUIRY_DELIVERY` configures, with no new variable, secret or webhook:

| `INQUIRY_DELIVERY` | Route assessment |
| --- | --- |
| `sheets` (official) | One row of the logistics sheet, then its Telegram channel |
| `webhook` (earlier) | Delivered to the n8n production webhook like a Trade Desk record (signature, `idempotency-key` header); n8n routes it to the Consol pipeline by `service.id` ([Earlier: the n8n webhook](#earlier-the-n8n-webhook)) |
| `log` | Kept in memory outside production, as for the Trade Desk |
| `cms` (optional, future) | **Not accepted (503)**: the CMS ingestion contract takes commodity inquiries only; the form offers the email draft. Route assessments stay on `sheets` until the CMS contract supports logistics-service inquiries. |
| unset | 503, as for the Trade Desk |

The record keeps the keys of a Trade Desk record (one webhook format for both); `service` identifies it, and
`service.id === "vietnam-cambodia-consolidation"` is n8n's routing rule. The body:

```json
{
  "reference": "HMV-2026-7KQ4XM",
  "createdAt": "2026-11-21T08:00:00.000Z",
  "locale": "en",
  "product": { "id": "vietnam-cambodia-consolidation", "name": "Vietnam–Cambodia Consolidation" },
  "service": { "id": "vietnam-cambodia-consolidation", "name": "Vietnam–Cambodia Consolidation" },
  "origin": "Binh Duong, Vietnam",
  "destination": "Phnom Penh, Cambodia",
  "volume": "4 pallets, 2.5 CBM, 900 kg",
  "application": "",
  "transport": "",
  "requirements": [
    { "key": "cargo", "label": "Cargo description", "value": "Electronic components in cartons" },
    { "key": "frequency", "label": "Expected frequency", "value": "Weekly" }
  ],
  "notes": "",
  "contact": { "company": "Example Co", "email": "ops@example.com", "name": "", "phone": "+84 28 1234 5678" },
  "source": {
    "page": "/logistics/vietnam-cambodia-consolidation",
    "landingPage": "/logistics/vietnam-cambodia-consolidation",
    "referrer": "https://www.google.com",
    "utm": { "source": "", "medium": "", "campaign": "" },
    "cta": "en_route_assessment"
  },
  "consent": {
    "inquiryProcessing": "Yes", "messagingContact": "Not provided", "processingReceivedAt": "2026-11-21T08:00:00.000Z",
    "checkboxTickedAt": "Not recorded", "version": "2026-12-31", "privacyVersion": "2026-12-31",
    "privacySha256": "fb9577f4fe70b3af7a7b4a7fbb38fb87af55b400036e67bb83b9929b6bf3b041",
    "processingText": "HMV may process this request and reply to me."
  }
}
```

Unlike a Trade Desk record, `origin`, `destination` and `volume` are the shipper's own text, and `source.cta` names the
call to action (`en_route_assessment`, `vi_route_assessment`). The idempotency key is the `idempotency-key` header.

Where the request carries each column of the Consol sheet, `HMV - Consol VN Cambodia Leads` (the mapping itself is
the n8n Consol workflow's):

| Column | In the request |
| --- | --- |
| Received At | `createdAt` (when the site accepted the request, ISO 8601 UTC) |
| Reference | `reference` |
| Language | `locale` (`en`, `vi`) |
| Service | `service.name` (`service.id` routes it) |
| Origin · Destination · Volume | `origin` · `destination` · `volume` |
| Cargo · Frequency | `requirements[]` with `key` `cargo` · `frequency` (`frequency` absent when not given) |
| Company · Contact Name · Business Email · WhatsApp / Phone | `contact.company` · `contact.name` · `contact.email` · `contact.phone` |
| Source Page · CTA Source · Referrer | `source.page` · `source.cta` · `source.referrer` (an origin only) |
| UTM Source · UTM Medium · UTM Campaign | `source.utm.source` · `source.utm.medium` · `source.utm.campaign` |
| Idempotency Key | the `idempotency-key` request header |
| Status · Owner · Notes | Pipeline columns kept in the sheet; the request's own `notes` field holds the shipper's optional notes |

 The form shows "sent" and the reference only after a
201; otherwise it keeps the answers and offers a retry (same idempotency key) and an email draft. An accepted request
emits `generate_lead` with `product: vietnam-cambodia-consolidation`, `route: route_assessment`.
