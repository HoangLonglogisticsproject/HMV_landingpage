# Analytics

| | |
|---|---|
| Status | 2027-01-01. The site records events in the visitor's page and sends them **nowhere**: GA4 and Meta Pixel are prepared (§4) and off, because no ID is set. What HMV can count today is in its own sheet (§5). |
| Code | `src/lib/analytics.js` (the only way in) · `src/lib/measurementRules.js`, `src/next/Measurement.tsx` (GA4 and Meta, once there is an ID and a yes) · `tests/unit/lib/analytics.test.js`, `tests/unit/next/Measurement.test.js` |

## 1. What exists today

`track(event, parameters)` appends an object to `window.dataLayer`, a list in the visitor's own tab. Nothing reads that list unless HMV has set an ID and the visitor has agreed (§4). Today no ID is set, and no script of a provider is loaded. The list is gone when the page is closed or reloaded; moving between pages of the site keeps it.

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
| `generate_lead` | The server has **accepted** an inquiry of any form. The one event that counts a lead | `product`, `locale`, `route`, `source`, `category`; of a gift also `destination`, `role`, `campaign` |
| `campaign_view` | Half of the homepage's campaign, or half a screen of it, was seen: once per page | `campaign`, `locale` |
| `campaign_click` | One of its links; `source`: `hero`, `destination`, `family`, `status`, `business`; `destination` only when the visitor chose a country themselves, never the one the page suggests; `way`: `out` from Vietnam, `in` to it, once the homepage asks it | `campaign`, `source`, `destination`, `way`, `locale` |
| `destination_select` | A country is chosen, on the homepage or in a form (`source`: `home`, `gift_page`, `parcels`): the one at the other end of a parcel, either way; its code or `other`, never what was typed | `destination`, `source`, `locale` |
| `form_start` | The first answer in the short gift request | `product`, `locale` |
| `parcel_status_request` | HMV has a question about a parcel. Support, never a lead | `locale` |
| `quick_rfq_start` | First change in the Quick RFQ | `product`, `locale`, `step` |
| `quick_rfq_requirement_complete` | Its first step passes | `product`, `locale`, `step` |
| `quick_rfq_contact_start` | Its contact step is shown, once per form | `product`, `locale`, `step` |
| `quick_rfq_submit` | It is sent | `product`, `locale`, `step` |
| `quick_rfq_success` | It is accepted | `product`, `locale` |
| `quick_rfq_error` | It is refused or unanswered | `product`, `locale`, `step`, `reason` |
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
| `parcel_price_view` · `parcel_package_select` · `parcel_service_add` · `parcel_service_remove` · `parcel_registration` | The two-way parcel page, which the public site does not show yet. A registration the customer completed alone is no lead; one HMV has to answer is a `generate_lead`, with `route` = `parcel_quotation` or `parcel_route` (nobody has confirmed the way). `outcome`: `priced`, `confirm`, `route`, `stopped`. `docs/inbound/PARCEL_JOURNEY.md`, "What is counted" | `way`, `country`, `outcome`, `package`, `service`, `locale` |

Sent from `features/inquiries/QuickRfq.jsx` and `RfqButton.jsx`, `features/trade-desk/TradeDesk.jsx` and `TradeDeskHost.jsx`, `features/inquiries/CommercialInquiry.jsx` (the Contact page, `source` `contact_<service>`: `generate_lead` only) and `features/route-assessment/RouteAssessmentForm.jsx` (the Vietnam–Cambodia route, the partnership assessment: `generate_lead` only), and `features/gift-parcels` (the gift page and the homepage's event).

## 3. What HMV must provide

1. **One of the two, never both** (two would count everything twice):
   - a GA4 property with a web data stream for `https://www.hmv-global.com`, and its Measurement ID (it begins with `G-`). **Recommended:** the events are fixed in the code, and nobody can add a script to the site from outside it;
   - or a Tag Manager container ID (it begins with `GTM-`), if marketing has to run several tags. Whoever may publish in the container can then run any script on the site, so its access list is a security decision.
2. **Who owns it:** a Google account of the company, not of a person, and the list of people with access.
3. **Consent:** in which markets visitors are asked before anything is measured, and who approves the wording. Until HMV decides otherwise, nothing is measured without a yes.
4. **The privacy notice:** approval of a paragraph on Google Analytics (`src/data/company/privacy.js`, English and Vietnamese). The notice of 2027-01-01 has it, for both providers; it waits for the owner's approval.
5. **Key event:** `generate_lead` is proposed as the only one. How long GA4 keeps event data (2 or 14 months), and whether it is linked to Google Ads (no by default).

## 4. How it is connected

Built, and off. No ID is in the code, the tests or the documents.

1. **Two variables, each off by default:** `NEXT_PUBLIC_HMV_GA_MEASUREMENT_ID` (`G-…`) and `NEXT_PUBLIC_HMV_META_PIXEL_ID` (digits only), set by the owner in the hosting. They are read when the site is built, so a change needs a new deployment. Missing, of another form, on a Preview or on a computer: no script, no cookie, no request, no question; the same page as today.
2. **The visitor is asked first** (`src/next/Measurement.tsx`). Before a yes nothing is loaded; after a no nothing is, on that device, until they change it on the privacy page. What happened before the yes is not sent afterwards.
3. **GA4** gets the events of §2, as `track()` has filtered them, and one `page_view` a page. The address is sent as the page, the campaign and the click of an advert (`gclid`, `gbraid`, `wbraid`, each in the form Google writes it). The campaign is in HMV's own words alone: `CAMPAIGN_TAGS` in `src/data/linkTags.js`. Any other source, medium or campaign is sent as `unlisted`, any other `utm_content` and every `utm_term` not at all, so an email address, a phone number or a parcel's code in a link cannot pass, whatever its length or encoding. Everything about advertising stays denied.
4. **Meta Pixel** gets page views and `Lead` (with the service's id only). Its automatic events, which read buttons and forms, are off. Meta's script reads the page's address and the page before by itself at every event, and has no option for another. So before each event the site first cleans both where they are read (`isReadable` in `Measurement.tsx`): the address keeps the campaign and the click under the same rule (`fbclid` too), the site's own choices (`?to=jp`, `?way=in`, `LINK_CHOICES`), a place the page has and a step of a form (`STEP_PLACE`); the page before is reduced to the name of its site. A page that does not exist (404) is not measured: its address is whatever somebody typed. Nor is a visit that begins with the link to a customer's registration (`#HMV-…`, `isRecord`), until another page is loaded: its own page takes the code and the key out of the address, but the browser keeps them in its record of the visit (`performance`), which any script can read. Put into the address of a page that is open and measured, it is taken out before any provider's script hears of it (`src/next/AnchorHistory.tsx`).
5. **In GA4, before the ID is used:** switch **Enhanced measurement** off as a whole. The site sends its own page views; *Form interactions* reads forms, and *Outbound clicks* would send the address of a link, which for the Trade Desk's WhatsApp link holds the inquiry's reference. Then mark `generate_lead` as the key event; register `destination`, `way`, `role`, `campaign`, `source`, `locale` as custom dimensions.
6. **Proof that it works:** on production, Tag Assistant and GA4's DebugView show `campaign_view` after a yes and nothing after a no; Meta's Test events shows one `Lead` for one accepted request. Only then may anyone say that events reach them.
7. **Off again:** delete the variable and deploy.

The site sends no Content-Security-Policy today. If one is added, it has to allow Google's hosts.

## 5. The Tết campaign: what to count, and where

**The funnel.** `campaign_view` → `campaign_click` → `destination_select` → `form_start` → `generate_lead` → Qualified → Quotation → Converted. The first four exist only while GA4 is on (§4). From the lead on, the logistics sheet is the record, with or without GA4: Sales writes `Qualified`, `Quotation`, `Converted` or `Lost` in its `Status` column.

**A valid lead** is a row of the logistics sheet with `Service Category` = `International Gift Parcels`, `Record Type` not `TEST`, `Status` not beginning with `DUPLICATE`, counted once per `Reference`. A `Parcel Status Request` is not one.

**Links to share.** One link per post or advert. The words after `utm_` are lowercase without accents; `utm_content` names the picture or the text. **Before a new post or advert is shared, its words are added to `src/data/linkTags.js`** (a small change, with a deployment); until then GA4 and Meta count it as `unlisted`. The sheet does not wait for it: the record of an inquiry keeps the link's words as they came, without an email address.

| Where | Link |
|---|---|
| Facebook post, for the sender | `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?as=sender&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=me_va_con#request` |
| Facebook post, for family abroad | `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?as=family&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa#request` |
| Zalo message, for the sender | `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?as=sender&utm_source=zalo&utm_medium=message&utm_campaign=tet_2027&utm_content=me_va_con#request` |
| Zalo message, for family abroad | `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?as=family&utm_source=zalo&utm_medium=message&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa#request` |
| Paid Facebook, once approved | the same, with `utm_medium=cpc` |
| HMV's own staff | `utm_source=internal&utm_medium=test`, left out of every report |

**One country.** Add `to=` when the post is about one country: the form opens with it. The nine: `us`, `gb`, `au`, `ca`, `kr`, `jp`, `sg`, `de`, `fr`. The shortest link is `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?to=jp`; a post for families in Japan is `https://www.hmv-global.com/vi/gui-qua-tu-viet-nam?to=jp&as=family&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027&utm_content=nguoi_than_o_xa#request`. `ask=advice` chooses advice instead of a quotation. For English, `/send-gifts-from-vietnam`. A country HMV has stopped stays stopped, whatever the link says.

**Paid, organic, internal.** `Traffic Type` says it (§ optional columns, `docs/inbound/TRADE_DESK_DELIVERY.md`): `Paid social` is a paid `utm_medium` (`cpc`, `paid_social`…) on a social network, `Paid` the same anywhere else; a paid link without such a medium counts as `Organic social`. An advert Google tagged by itself (`gclid`, no `utm_source`) is recorded as `google / cpc`, so `Paid`. Out of every count: `Record Type` = `TEST`, `DUPLICATE`, a `Parcel Status Request`, and a request that failed, which has no row and no `generate_lead`.

**Two formulas.**

- Conversion = sessions with a valid lead ÷ eligible sessions (sessions that saw the campaign or the gift page, without staff). Its lower half needs GA4: **until GA4 is on, write "no data", not a number.**
- Cost per lead = what was spent on the campaign ÷ its unique valid leads. The spend comes from Meta or Google, by hand.

**In the sheet**, on a tab of its own. Replace the letters by the columns of your sheet: `R` Reference, `S` Service Category, `T` Record Type, `U` Status, `C` UTM Campaign, `N` UTM Content, `D` Destination Code. With a sheet in Vietnamese the separator is `;`.

```
Valid leads of the campaign
=COUNTUNIQUE(IFERROR(FILTER(Leads!R2:R, Leads!S2:S="International Gift Parcels", Leads!T2:T<>"TEST", NOT(REGEXMATCH(Leads!U2:U&"", "^DUPLICATE")), Leads!C2:C="tet_2027")))
The same for one picture: add  , Leads!N2:N="me_va_con"     for one country: add  , Leads!D2:D="JP"
Cost per lead (spend typed in B1, the leads above in B2)
=IF(B2=0, "no lead yet", IF(B1="", "spend not entered", B1/B2))
Conversion (eligible sessions of GA4 typed in B3)
=IF(B3="", "no data: GA4 is off", B2/B3)
```

No name, phone number, email address, item, tracking number or reference goes to GA4 or Meta. There is no public dashboard, and none is planned.

References: [events with the Google tag](https://developers.google.com/analytics/devguides/collection/ga4/events?client_type=gtag) · [the data layer](https://developers.google.com/tag-platform/tag-manager/datalayer) · [consent mode](https://developers.google.com/tag-platform/security/guides/consent) · [enhanced measurement](https://support.google.com/analytics/answer/9216061) · [keeping personal data out](https://support.google.com/analytics/answer/6366371)
