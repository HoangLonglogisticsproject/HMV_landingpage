# Analytics

| | |
|---|---|
| Status | 2026-12-24. The site records events in the visitor's page and sends them **nowhere**: neither GA4 nor Google Tag Manager is installed. |
| Code | `src/lib/analytics.js` (the only way in) · `tests/unit/lib/analytics.test.js` |

## 1. What exists today

`track(event, parameters)` appends an object to `window.dataLayer`, a list in the visitor's own tab. Nothing reads that list: the repository has no Google tag, no Tag Manager container, no other analytics script, no ID and no variable for one. The list is gone when the page is closed or reloaded; moving between pages of the site keeps it.

Checked in the browser on 2026-12-24: 15 pages and one Quick RFQ (answered by the test, not by the server) contact the site itself, Google Fonts and the Google map in the footer, and no analytics host.

**So no event reaches GA4, and no report can count them yet.** "Ready" below means that the event is sent to the list at the right moment, with the right parameters, and is tested.

### No personal data

- An event that is not on the list is ignored, and so is a parameter the event does not name.
- A value is a slug: lowercase letters, digits, `-` and `_`, starting with a letter, 40 characters at most. An email address, a phone number, a name with a capital or a space and a sentence are dropped.
- A one-word name in lowercase would look like a slug. That is why the callers pass ids and constants only (a product of the catalogue, a product group, the place of a button), never what a visitor typed. A product the visitor typed and the catalogue does not know is counted as `trade_product_unlisted`, without its words.
- No form puts an answer in the address of a page, so a page address carries none either.
- An inquiry the server recorded as `TEST` sends no `generate_lead`.

## 2. The events that are ready

| Event | When | Parameters |
|---|---|---|
| `generate_lead` | The server has **accepted** an inquiry of any form. The one event that counts a lead | `product`, `locale`, `route`, `source`, `category` |
| `quick_rfq_start` | First change in the Quick RFQ | `product`, `locale`, `step` |
| `quick_rfq_requirement_complete` | Its first step passes | `product`, `locale`, `step` |
| `quick_rfq_contact_start` | Its contact step is shown, once per form | `product`, `locale`, `step` |
| `quick_rfq_submit` | It is sent | `product`, `locale`, `step` |
| `quick_rfq_success` | It is accepted | `product`, `locale` |
| `quick_rfq_error` | It is refused or unanswered | `product`, `locale`, `step`, `reason` |
| `home_event_click` | One of the two links of the season's event on the homepage. It shows where people stop, not a result: a visit is not a request | `role`, `locale` |
| `gift_check` | A gift parcel is checked, on the visitor's device. Not a lead | `destination`, `role`, `outcome`, `locale` |
| `gift_draft` · `gift_copy` | The text of a gift inquiry is prepared, then copied. Neither is sent to HMV. Not a lead | `destination`, `role`, `locale` |
| `home_supply_plan_click` | A button that leads to the Quick RFQ, on HMV Global AgriTrade and the product pages (the name dates from when the form was on the homepage) | `source`, `locale` |
| `trade_desk_open` | The Trade Desk opens | `source`, `product`, `locale` |
| `trade_product_selected` | A product is chosen or preselected, or a product outside the catalogue is described (`non-catalog`) | `product`, `source`, `category` |
| `trade_product_unlisted` | A typed product is not in the catalogue | `source`, `locale` |
| `trade_destination_completed` | The destination is answered | `product` |
| `trade_volume_completed` | The volume is answered | `product` |
| `trade_route_rfq` | The requirement is complete: ready for a quotation | `product` |
| `trade_route_discovery` | The buyer is still exploring, or the product is outside the catalogue | `product`, `category` |
| `trade_contact_start` | The contact card opens, once per conversation | `product`, `route`, `category` |
| `import_open` | A product or a side of the trade is opened on an import page. Not a lead | `market`, `product`, `role`, `locale` |
| `import_status` | Non-GMO, GMO or neither yet is chosen there. Not a lead | `market`, `product`, `role`, `status`, `locale` |
| `import_print` | The checklist is printed. Not a lead | `market`, `product`, `role`, `locale` |

Sent from `features/inquiries/QuickRfq.jsx` and `RfqButton.jsx`, `features/trade-desk/TradeDesk.jsx` and `TradeDeskHost.jsx`, `features/inquiries/CommercialInquiry.jsx` (the Contact page, `source` `contact_<service>`: `generate_lead` only) and `features/route-assessment/RouteAssessmentForm.jsx` (the Vietnam–Cambodia route, the partnership assessment: `generate_lead` only), and `features/gift-parcels` (the gift page and the homepage's event).

## 3. What HMV must provide

1. **One of the two, never both** (two would count everything twice):
   - a GA4 property with a web data stream for `https://www.hmv-global.com`, and its Measurement ID (it begins with `G-`). **Recommended:** the events are fixed in the code, and nobody can add a script to the site from outside it;
   - or a Tag Manager container ID (it begins with `GTM-`), if marketing has to run several tags. Whoever may publish in the container can then run any script on the site, so its access list is a security decision.
2. **Who owns it:** a Google account of the company, not of a person, and the list of people with access.
3. **Consent:** in which markets visitors are asked before anything is measured, and who approves the wording. Until HMV decides, the plan below measures nothing without a yes.
4. **The privacy notice:** approval of a paragraph on Google Analytics (`src/data/company/privacy.js`, English and Vietnamese). Today's notice speaks of usage events only and names no analytics provider.
5. **Key event:** `generate_lead` is proposed as the only one. How long GA4 keeps event data (2 or 14 months), and whether it is linked to Google Ads (no by default).

## 4. How it will be connected

Not built yet, on purpose: there is no confirmed ID, and no made-up one goes into the code, the tests or the documents.

1. **One variable, off by default:** `NEXT_PUBLIC_HMV_GA_MEASUREMENT_ID`, set by the owner in the hosting, for Production only. It is read when the site is built, so a change needs a new deployment. Missing, empty or not of the form `G-` plus capitals and digits: no script, no cookie, no request, the same page as today. A Preview and a local build stay off even if the variable is set there (the rule of `src/next/indexability.js`).
2. **Where:** one small component in `src/next/Document.tsx`, the document all four root layouts share, loading Google's script with `next/script` after the page has become usable.
3. **Consent first:** `ad_storage`, `ad_user_data`, `ad_personalization` and `analytics_storage` are `denied` by default, set before any other command; the visitor's answer updates `analytics_storage` only.
4. **The events:** `track()` keeps its lists and its filter, and hands the filtered event to `gtag('event', name, parameters)`: the Google tag alone does not take the objects written today, which are in Tag Manager's format. With a Tag Manager container they stay as they are, and each becomes a Custom Event trigger.
5. **In GA4:** keep page views on browser history changes (moving between pages does not reload them); switch off **Form interactions** in enhanced measurement: it counts every press of a send button, while `generate_lead` counts accepted inquiries only.
6. **Tests to add with it:** without the variable, and with a malformed one, nothing is rendered and no analytics host is contacted; `scripts/build-for-e2e.mjs` clears the variable like the commercial channels; no event before consent.
7. **Proof that it works:** on production, with Google's Tag Assistant, `trade_desk_open` and `home_supply_plan_click` show in GA4's DebugView with their `source`. Only then may anyone say that events reach GA4.
8. **Off again:** delete the variable and deploy.

The site sends no Content-Security-Policy today. If one is added, it has to allow Google's hosts.

References: [events with the Google tag](https://developers.google.com/analytics/devguides/collection/ga4/events?client_type=gtag) · [the data layer](https://developers.google.com/tag-platform/tag-manager/datalayer) · [consent mode](https://developers.google.com/tag-platform/security/guides/consent) · [enhanced measurement](https://support.google.com/analytics/answer/9216061) · [keeping personal data out](https://support.google.com/analytics/answer/6366371)
