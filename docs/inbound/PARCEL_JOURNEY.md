# International parcels, both ways: how a customer registers one

`/international-parcels` (`/vi/gui-hang-quoc-te`), in HMV Global Logistics. An individual sends a parcel from Vietnam or to it, sees what it costs, and
registers it without anybody at HMV, where the lane and the goods allow it. Where they do not, the same form asks HMV for a quotation, once.
Company cargo is not here (`/contact`, service `logistics`), and the Tết gift page (`/send-gifts-from-vietnam`) stays as it is.

**State on 2027-01-02: a trial, closed on the public site.** The page is *prepared* (`src/next/pageOpen.ts`): a local build and a Vercel Preview show it, and
on Production the page and its two endpoints answer 404 and nothing links to them: the homepage's campaign, its hero, the menu, the Logistics page, the gift page, the parcel status page and Contact lead here only where the page is open. Its prices are an invented example, its registrations stay in the
memory of the trial's server, and it sends nothing to a sheet, a channel, a carrier or a bank.

## The way of a parcel

1. **The parcel** (`features/parcels/ParcelForm.jsx`, `rules.js`): the direction, the country at the other end, the place at each end, the goods line by line, why it is sent,
   the weight and the three sides of the closed box. No name and no phone number. One registration is one parcel.
2. **The service** (`ServiceStep.jsx`): `POST /api/parcel-quote` answers with one of three (`src/next/parcels/quote.js`):
   - `priced`: the packages that take this parcel, each with its price or "HMV báo giá", those that do not and why, the services that can be added, the fees that may come later,
     until when the price holds, and how the charged weight came about;
   - `confirm`: a person at HMV answers first, and why. The page says "HMV báo giá", never 0 đồng; where nobody has confirmed the way (`route`, always the first reason) it asks for a look
     into the route, and speaks of no price and no schedule;
   - `stopped`: HMV does not take it, and why. There is no way on but to correct the parcel. The same rules apply under every country, "another country" included.
3. **The order** (`OrderForm.jsx`, `contract.js`): who registers, who sends, who receives and who pays are four answers. Only what this order needs is asked. Customs reads the
   value of each line of goods and where they were made; a value that cannot be meant in its currency (60 đồng) is asked again.
4. **The registration** (`Registration.jsx`): `POST /api/parcel-registration` prices the parcel again, with the lanes, the season and the clock of that moment. It records the order only if the
   total is the one the customer saw. Otherwise the customer sees the new price and agrees again.

A request sent twice, or again after a lost answer, has the same key and gets the same code (`store.js again`). A code is given only for what is recorded.

| Recorded state | Meaning |
| --- | --- |
| `REGISTERED_AWAITING_HANDOVER` | Everything is there, at a price the customer accepted. Nothing is booked, paid or received |
| `AWAITING_HMV_PRICE` | HMV owes a quotation: no price on the page, or the scale says more than the chosen package takes |
| `AWAITING_ROUTE_CHECK` | HMV owes an answer on the route itself: nobody has confirmed that it can take anything that way. Nothing is booked, and no price or date has been spoken of |
| `AWAITING_CUSTOMER_APPROVAL` | HMV's scale says more than the customer agreed to pay. The parcel waits for a yes |
| `PRICE_CONFIRMED` | Weighed, and the price is final |
| `DECLINED_BY_CUSTOMER` | The customer does not send it at the new price |

The other three are **played on a review copy alone** ("When HMV's scale says something else"). The states after them belong to operations and have no data here. **Proposed**, for the system that will hold them:
`PAID` → `DEPARTED` (the courier's number exists from here on) → `DELIVERED`; and for a quotation `QUOTED` → `ACCEPTED`, or `EXPIRED`.

### When HMV's scale says something else

`src/next/parcels/weighing.js`. The registration keeps the price as the customer accepted it, line by line, and the version it came from, so that a later question is answered by that day's prices.

- Less to pay: the customer pays less. Up to `bears` more: HMV pays it, and nobody is asked. More than that: the customer is asked first, and the parcel waits.
- A fee that came up (a box that has to be closed again) counts only if it was in the list the customer saw before they agreed.
- Too large or too heavy for the package, dearer there than a better one, or a size HMV looks at before it has a price (an oversized box to the U.S.): nothing is charged, and a person at HMV offers another way.

On a review copy, the page of a registration has a yellow box that plays the scale (`PATCH /api/parcel-registration`; 404 on the public site). **With real parcels** operations weigh, signed in
to their own system, and a yes to more money is given on the registrant's own phone or email: the link may have been passed on.

## Who still has to do something by hand

A standard parcel (a priced lane, ordinary goods, a gift or own belongings, a known size) is registered without anybody. What still takes a person, and what would end it:

| Step | Today | What ends it |
| --- | --- | --- |
| A lane HMV supplies, without prices: every lane from Vietnam but the example's | HMV quotes | A published version for the lane |
| A lane nobody has confirmed: every parcel to Vietnam, and every country outside the nine | HMV looks into the route, then quotes | A partner, then `supplied: true` on that lane's own line |
| Bought goods, food, cosmetics, electronics, doubtful words, an unclear address, an unknown size | HMV looks first | Nothing should, for most; a rule per group of goods for some |
| Premium | HMV quotes each parcel | A contract with the carrier: its time in transit, its conditions, its price |
| A pickup outside the priced areas | HMV quotes the fee | A fee per area, from whoever collects |
| Agreeing on where and when a parcel is handed over | Nobody, once `HANDOVER` is filled in | The addresses and hours, approved |
| Opening, weighing, measuring | HMV | Stays: customs and safety ask for it |
| A yes to a higher price | The customer, on the page (played) | A message with a one-time code |
| Payment, the label, the customs papers, the tracking number, a claim | HMV | The back office (below) |

## Why the parcel is sent, and what customs is told

`rules.js PURPOSES`. Asked of every parcel, both ways, with nothing chosen in advance. HMV promises no exemption, no tax in the price and no clearance: customs decides.

| Purpose | On the page | To the United States, as read on 2027-01-01 |
| --- | --- | --- |
| `gift` | Registered without HMV | 19 U.S.C. 1321(a)(2)(A) stands: a true gift, up to USD 100 per recipient and day. Above it none of the gifts is exempt (19 CFR 10.153) |
| `own` | Registered without HMV | Not exempt by itself. Household effects used abroad for a year or more by whoever moves there may be free, on the owner's declaration (Form 3299, 19 CFR 148.6 and 148.52); new things, and those of somebody who stays abroad, are not. Operations handle it by hand |
| `bought` | HMV looks at the papers first | A purchase, whatever it costs and whoever sends it: the exemption of USD 800 is suspended (CBP Dec. 26-12 and 26-13, interim final rules of 24 June 2026) and ends by law on 1 July 2027 (Pub. L. 119-21, sec. 70531), so an entry and duty |
| `sale` | Stopped, with a link to the freight quotation | Commercial cargo |

Where gifts of several senders travel in one shipment, the exemption holds only if each is wrapped and addressed to its recipient, marked as a gift of at most USD 100, and listed apart in the
manifest (19 CFR 10.153(d)). That is work for operations, and the reason why the value and the origin are asked for line by line.

### Three codes

| Code | Looks like | What it is |
| --- | --- | --- |
| Inquiry reference | `HMV-2027-XXXXXX` | A question to HMV, from every other form of the site |
| Registration code | `HMV-P-2027-XXXXXX` | A registered parcel, or a request to price one. Never a tracking number |
| Tracking number | the courier's | Exists once the parcel has been handed over. The site has no source of it |

`/parcel-status` tells them apart (`src/features/parcel-status/contract.js`).

The link to a registration is `…/gui-hang-quoc-te?way=out&to=us#<code>.<key>`. The key is behind the `#`, which browsers send to nobody; the page sends it in a header, so it is in no log of addresses.
As it opens, the page takes the code and the key **out of the address**, which then says `#done-1` (the first registration this tab has opened). An address is read by whoever measures visits and stays in the
browser's history. Put into the address of a page that is already open, the link is taken out by `src/next/AnchorHistory.tsx`, which every document has listening first, before any provider's script.
The price: the address in the browser's bar opens nothing in another tab, and the page says so. The link to keep or to pass on is the one the page shows and copies.
Whoever holds the link sees the state, the two places, the services, the total and what the scale said, never a name, a number, an address, the goods or a word the customer wrote (`contract.js viewOf`).

## The words of an address

| Word | Values | Meaning |
| --- | --- | --- |
| `way` | `out` from Vietnam, `in` to it | The direction. The page always writes it |
| `to` | a country's code, `other` | The country at the other end, either way |
| `as` | `sender`; `family`: their family sends, so they receive | Who the visitor is |
| `from` | `home`, `home_destination`, `home_family`, `home_hero`, `logistics`, `menu`, `gifts`, `status`, `contact` | The button that led here. **Never the direction** |
| `utm_*` | | Kept as they came |
| `#service`, `#confirm`, `#done-1` | | The step, so that Back goes one step back |

**Whose word counts:** the link's; for what the link leaves out, the last one said in this tab, on the homepage or here (`features/gift-parcels/chosen.js`); then the parcel as it was; then from Vietnam. So a visitor in Japan
who chose "to Vietnam" on the homepage keeps the direction and the country through every button, the other language, a reload and Back. A role that only a link had said is not carried to the next link.
A new word for one of these is added to `src/data/linkTags.js` as well, or measurement takes it out of the address (`tests/unit/next/Measurement.parcels.test.js` runs the two together).

On a review copy alone: `at=2027-02-10T09:00` (Vietnam time) shows another day; `closed=KR,JP` stops lanes from Vietnam and `closedIn=US` lanes to it.

The parcel, the choice and the links to the registrations it has opened are kept in this tab's storage (`journey.js`), so Back, a reload and the other language keep them; they are gone when the tab is closed. The order names people:
it is in the page's memory alone and is gone with it.

## Places: many in every country, Vietnam included

`src/data/logistics/localities.js`, searched without accents and by any name people use (`src/lib/nameSearch.js`).

- **Vietnam:** the 34 provinces and cities of 2025-07-01, and under them the 63 areas people still name. Both are kept on purpose: the address is written with the unit of today, while
  **the price of a pickup belongs to an area**. Since the merger one province may hold a city centre, an industrial area and an island, which no single pickup price fits.
  About 190 towns, districts and short names lead to their area ("Quận 7", "Nha Trang", "Phú Quốc", "Nhơn Trạch"), and so does a whole address typed in one go.
- **The nine countries:** states, provinces, prefectures or regions. Singapore is one city. In the U.S., Australia and Canada the postal code names the state and fills it in, and a code that belongs to another state is pointed out.
- **Any other country:** its name from the site's list, and the city by hand. A name that is in the list cannot be written by hand to get past a stopped lane.
- **A name that may be several places is never settled for the customer** (`SearchPicker several`): "Cần Thơ" is today three of the 63 areas, so the list says so and waits for a choice.
- The 63 areas are those the carriers still price by. Before a price per area is published, each carrier confirms its own list of areas: theirs, not this one, is on the bill.

## Where a parcel is handed over

`src/data/logistics/handover.js`, the one place to change: the points with their addresses and hours, and the holidays. `HANDOVER` is the public site's and is **empty** until HMV has approved it; the page
then says that HMV makes contact. `HANDOVER_SAMPLE` is a review copy's, marked as an example. With a point known, the page shows it before and after the registration, with its next opening, and
nobody has to call. Where HMV collects, and for how much, is the add-on `pickup` of the tariff, with a line for
each price: its `areas` are among the 63, and an area no line names is one HMV prices by hand. Later, the registration code can be printed as a QR code: the code alone, never the key of the link.

## The price

The website knows only what a customer may see. `src/next/parcels/tariff.js` describes a **published version**: from when until when, how many hours a quotation stands, what HMV bears after weighing, and
lanes by direction and country. A lane has only the packages HMV has there, its zones, its surcharges, its services and the fees that may come later. A package has the goods and the size it takes, its
rates by zone, **its own volume divisor** and the day its rates end. The rows of its rates are its steps of weight, and the last is the heaviest parcel it prices. **No lane is read for the other direction.**

- A package whose rates have ended is gone that minute, whatever the version says. When none is left, HMV quotes.
- A package without a price (`onRequest`) is shown as one HMV quotes: choosing it makes the order a request.
- A lane lists its packages from the simplest to the best. One that costs no less than a better one is not offered, and the page says so: two carriers count a light, large box for different weights, so
  the "saving" one may be the dearer.
- A time in transit is shown only when the version has it, and a version has it only once somebody has confirmed it.
- Before any price the server looks at the lane, the purpose, the goods, the size, the address and the words of the items. The log names the lane and the version, never a figure.

The three names are a proposal, and no lane has to have all three: **Economy**, a saving service with its own limits; **Priority**, HMV's own line by air; **Premium**, an express courier, quoted
parcel by parcel until its contract is there. A promise to pay for a loss (`protection`) is a service of its own, apart from speed, and cannot be published without the policy it stands on.

The sample in the repository is **invented** and is used on review copies alone (`service.js tariffsOf`). 2 kg, 30 × 20 × 20 cm to the U.S.: 1.000.000 (Economy), 1.500.000 (Priority), quoted (Premium);
Priority with pickup and Tết wrapping is 1.750.000; 2 kg in a box of 40 × 30 × 25 cm is charged as 5 kg with the sample's divisor of 6000.

### A rate card

What a parcel costs, what an agent pays and what an order has to leave never reach the website. They are in a **rate card**, which management keeps in the back office (until there is one: a file on a
computer of HMV's), and `scripts/publish-parcel-tariff.mjs` checks it and makes the published version from it. One fault, and nothing is published:

`node scripts/publish-parcel-tariff.mjs <rate card> [<published version>]`

| Kept in a rate card | Field |
| --- | --- |
| Cost, agent price, retail price | a row: `cost`, without VAT; `agent` and `retail`, VAT in them; up to `upTo` kg, or `perKg` from `from` to `upTo` by `step` |
| Promotion | `promo`: `off`, `from`, `until`. Checked by the same rules as the ordinary price |
| Least price, least contribution | `floor` of a package; `keeps` of a lane: `part` of the price without VAT, and `least` đồng per parcel. What HMV bears after weighing, `bears`, is never more than `least` |
| Cost of a payment | `fee` |
| VAT | `taxes`, below: never a rate for everything |
| Exchange rate, fuel | `fx` by currency, with its end; `currency` of a package, a surcharge, a service or a fee; `fuel` of a package |
| Validity | `from`, `until` of the version, of a package, of an exchange rate, of a promotion. The earliest wins |
| Country, zone, postal code, direction | `lanes` (`out-US`, `in-US`), `zones` by `zips`, `regions` or `areas` |
| Weight and volume | `divisor`, and the rows themselves: their steps are the rounding |
| Surcharges, services, later fees | `surcharges`, `addOns`, `fees`, each with `cost` and `price`. Several lines of one service: a price for each group of `areas` |

Faults: `belowLeast`, `promotionBelowLeast` (each with the least price that would do), `falls` (a heavier parcel cheaper than a lighter one), `badRow`, `unknownZone`, `expired`, `noExchangeRate`,
`daysUnconfirmed`, `noPolicy`, `noPeriod`, `bearsTooMuch`, `noTax`, `taxTwice`, `taxEnds`, `taxUnconfirmed`, and `notStandard`: a price for goods that come back (RTO) is no price for a parcel somebody books.

**Tax is the accountant's word, service by service.** The code knows no rate and decides nothing about HMV's duties. Each entry of `taxes` says:

| Field | What it says |
| --- | --- |
| `rate` | 0.1 for 10 %. Zero is a rate as well, and has to be confirmed like any other |
| `services`, `lanes` | Each package, service, surcharge and fee by its `id`, each lane by its own (`out-US`, `in-US`). There is no "all": a new service or lane has no tax until somebody says so |
| `from`, `until` | When it is in force. It has to stand as long as the price does: where a rate changes, the version ends and another begins |
| `basis` | The ground, in the accountant's words: the article, and whether the service is taxed at zero or not taxed at all. The two differ for what HMV may deduct, so for what its costs are |
| `confirmedBy`, `confirmedAt` | Who, and when |

A price without exactly one such entry is not published. The published version has the price the customer pays, the tax in it, and neither the rate nor the ground.

An example, **every figure invented** (the tests read it here):

```json
{
  "version": "EXAMPLE-2027-02", "sample": true, "from": "2027-02-01T00:00:00+07:00", "until": "2027-03-01T00:00:00+07:00", "holds": 24, "bears": 20000, "fee": 0.02,
  "fx": { "USD": { "rate": 20000, "until": "2027-02-20T00:00:00+07:00" } },
  "taxes": [
    { "rate": 0.1, "services": ["economy", "priority", "remote"], "lanes": ["out-US"], "from": "2027-01-01T00:00:00+07:00", "until": "2027-07-01T00:00:00+07:00",
      "basis": "invented for this example", "confirmedBy": "the accountant", "confirmedAt": "2026-12-28T09:00:00+07:00" },
    { "rate": 0.08, "services": ["pickup", "repack"], "lanes": ["out-US"], "from": "2027-01-01T00:00:00+07:00", "until": "2027-07-01T00:00:00+07:00",
      "basis": "invented for this example", "confirmedBy": "the accountant", "confirmedAt": "2026-12-28T09:00:00+07:00" }
  ],
  "lanes": {
    "out-US": {
      "keeps": { "part": 0.1, "least": 100000 },
      "zones": [{ "id": "west", "regions": ["CA"] }],
      "packages": [
        {
          "id": "economy", "rate": "standard", "until": "2027-02-25T00:00:00+07:00", "takes": { "kinds": ["clothes", "paper"], "longest": 60 }, "divisor": 6000, "currency": "USD", "fuel": 0.1,
          "rates": {
            "west": [{ "upTo": 1, "cost": 10, "agent": 400000, "retail": 500000 }, { "upTo": 2, "cost": 15, "agent": 600000, "retail": 700000 }],
            "*": [{ "upTo": 1, "cost": 12, "agent": 450000, "retail": 600000 }, { "from": 2, "upTo": 10, "step": 1, "perKg": { "cost": 9, "agent": 300000, "retail": 400000 } }]
          },
          "promo": { "off": 0.1, "from": "2027-02-10T00:00:00+07:00", "until": "2027-02-12T00:00:00+07:00" }
        },
        { "id": "priority", "rate": "standard", "takes": { "kinds": ["clothes", "paper", "personal"] }, "divisor": 5000, "floor": 800000, "suggested": true,
          "days": { "least": 7, "most": 12, "confirmedBy": "the carrier's letter" }, "rates": { "*": [{ "upTo": 5, "cost": 500000, "agent": 800000, "retail": 1000000 }] } },
        { "id": "premium", "rate": "standard", "takes": { "kinds": ["clothes"] }, "onRequest": true }
      ],
      "surcharges": [{ "id": "remote", "zips": ["821"], "cost": 100000, "price": 200000 }],
      "addOns": [{ "id": "pickup", "areas": ["tp-ho-chi-minh"], "cost": 20000, "price": 50000 }, { "id": "pickup", "areas": ["dong-nai", "binh-duong"], "cost": 60000, "price": 110000 }],
      "fees": [{ "id": "repack", "cost": 30000, "price": 60000 }]
    }
  }
}
```

### Before real prices

This repository is public: no real tariff, cost or margin may ever be in it, in a commit, a test, a log or a picture.

1. HMV approves a rate card: each lane and direction, the packages that exist with their benefits, the time in transit and from when it counts, what is included, pickup by area; and the accountant confirms the tax of each service (`taxes`). The command above refuses a
   card that is no sample anywhere inside this repository's folder.
2. The **published version alone** is kept in a private place the server can read (a private table, or the back office's endpoint). `tariffsOf` reads it there. This is the one function to change.
3. One person writes a version and another approves it: who, when, from, until.
4. Each carrier confirms its conditions in writing, goods by goods: where two of its papers disagree, the stricter one is published.
5. A lane to Australia or Canada needs its size rule here first: `sizeOf` (`src/features/gift-parcels/rules.js`) has one for each, and `quote.js` and `weighing.js` ask only that of the U.S., the one lane with prices.
6. The later fees are the lane's, one list for all its packages. Where two carriers ask for different sums, the list has the higher one.

### Before real registrations

1. **A database** with the idempotency key unique, in place of `trialStore` (`storeOf` in `store.js`): the trial's memory is lost with the server, and two servers do not share it. Until then Production answers 503, never a code.
   A sheet is no store for orders: one request reads it five or six times (`src/next/inquiry/sheets.js`), and Google allows 60 reads a minute, so some ten orders in the same minute are its end.
2. **The privacy notice and the agreements**, in both languages. The draft is on the privacy page of a review copy and in the form (`order.data` in `src/data/logistics/parcels.js`). Once it is approved: move it into `src/data/company/privacy.js`, take a new date for `PARCEL_CONSENT`.
3. **Where a parcel is handed over:** `HANDOVER`, above. Without it the customer still waits for a call, which is the step this page is to save.
4. **The lane is confirmed**, with who and when: its supply (`supplied`) and its schedule (`yearRound: true`, or `status: 'open'` with its last handover), in `giftSeason.js` from Vietnam and in `parcelLanes.js` to it.
   On a real version a lane whose schedule is not makes every parcel wait for a person (`laneCheck`), whatever its prices. No schedule is confirmed on 2027-01-02, either way.
5. The row and the message below, once HMV has agreed to them.
6. The path in `PAGES` (`src/i18n/routes.js`), which opens the page, its links and its place in the sitemap.

## Who holds what, later

The website sells. The back office (CMS_HMV: a NestJS API, the only owner of business rules, on PostgreSQL, with sessions, roles, an audit log and approvals) manages. Operations handle parcels.
**Nothing of this is built here**; it is why the website was given so little to know.

| | Holds | Never holds |
| --- | --- | --- |
| Website | The published version, the form, the customer's link | A cost, a margin, an agent's price, the list of orders |
| Back office | Rate cards and their versions, a second person's approval, orders with the price as accepted, profit by parcel | |
| Operations (screens of the back office) | Receiving, weighing, photographs, labels, manifests, tracking numbers | Prices it could change |
| Logistics sheet and Telegram | The lead and the alert, as today | The other people of an order, their addresses, its values, its state |

The website would read the published version from the back office and send it each registration signed, with its idempotency key, as it already can for inquiries. One PostgreSQL is enough for
both at the start: a schema of its own for prices and orders, apart from articles and leads, with the key unique, money in whole đồng, and a history of states that is only ever added to.

## The row and the message it would be

Prepared and tested (`contract.js leadOf`, `tests/unit/next/parcels/service.test.js`), **not connected**. The order stays in its own store. The logistics sheet and its present Telegram channel would get one row and one message, in the shape of the other shipment requests. No new channel.

| Column | Value |
| --- | --- |
| `Reference` | `HMV-P-2027-…` |
| `Service Category` / `Inquiry Type` | `International Parcels` / `Parcel Registration`; `Parcel Quotation` when HMV has to price it; `Parcel Route Inquiry` when it has to look into the route first |
| `Origin`, `Destination` | both places, in the direction of the parcel |
| `Volume` | weight and sides |
| `Requirements` | the purpose, the items, the kind of address, the package or what matters more, the services (each without a price marked `HMV to price`), the total shown with its tariff and charged weight or "None: HMV prices it", why it has to be looked at, who pays |
| `Messaging Preference` | `Phone call`, `Zalo`, `WhatsApp` or `Email`: always what the customer chose |
| `Notes` | `PARCEL REGISTRATION · REGISTERED_AWAITING_HANDOVER · VN → US · registered by the sender`, then `The customer writes: …`, last, because a message is cut from its end |
| `CTA Source` | `home_event`, `home_event_destination`, `home_event_family`, `home_hero_parcels`, `logistics_parcels`, `menu_parcels`, `gifts_parcels`, `status_parcels`, `contact_parcels`, or `parcels_page` |

### Where each answer goes

From the customer to the last place that holds it. **The order** is the record of the parcel itself (`contract.js registrationOf`); **the sheet** and **the channel** are the lead (`leadOf`); **counted** is what GA4 and Meta
could ever see (`src/lib/analytics.js`; both are off). The page and the server check with the same functions (`rules.js parcelErrors`, `contract.js orderErrors`), and the server drops every field these tables do not name.

| The customer's answer | Checked | The order | The sheet | The channel | Counted | Why there, and no further |
| --- | --- | --- | --- | --- | --- | --- |
| Direction | `out` or `in` | yes | `Shipping Direction`, `Notes` | `Notes` | `way` | Every rule after it depends on it |
| Country at the other end, or the name of one that is not listed | a code of the list; a name of 2–80 characters that no listed country has | yes | `Origin`, `Destination`, both country codes, `International Market` | `Origin`, `Destination`, `Notes` | its code, or `other` | Demand by market. The name somebody typed is their text, so it is counted by nobody |
| Area in Vietnam, place abroad, city, postal code | the lists of places; 2–80 characters; the country's postal format | yes | `Origin`, `Destination` | the same | no | The collection and the last part of the way are priced by them |
| Kind of address | `home`, `business`, `unsure`; a PO box is refused | yes | `Requirements`, `Delivered to` | no | no | A shop or a company costs more to deliver to. **Was lost until 2027-01-02** |
| Purpose | one of four; `sale` is refused | yes | `Requirements`, `Purpose` | no | no | What customs asks first |
| Each item: its group, its name, how many | 1–10 lines; 2–120 characters; 1–999 | yes | `Requirements` and `Cargo` | `Cargo` | no | HMV checks the goods from it |
| Weight and three sides, or "not known yet" | above 0, or said to be unknown | yes | `Volume` | `Volume` | no | What is charged |
| Package, or what matters more (a lower price, a faster delivery) | one this answer offers | yes | `Requirements` | no | the package | |
| Added services | those this answer offers | yes | `Requirements`, each without a price marked `HMV to price` | no | each, as it is added or taken out | |
| The total the customer saw | equal to the server's own of that moment, else asked again | yes, line by line, with its tariff | `Requirements`, `Total shown` | no | no | A later question is answered by that day's prices |
| Who registers, who pays | one of three each | yes | `Requester Role`, `Payer Role`, `Requirements`, `Notes` | `Notes` (who registers) | no | |
| Name, phone number, email of the one who registers | the contact rules of every form of the site | yes | `Contact Name`, `WhatsApp / Phone`, `Business Email` | the same | **never** | HMV answers them |
| The way they want to be reached: a call, Zalo, WhatsApp, email | one of four | yes | `Messaging Preference`, and the number in `Messaging Contact` for an app | the same | no | **Until 2027-01-02 a call and an email left the same blank** |
| The sender or the recipient, when it is somebody else: name and number | 2–100 characters; 7 digits or more | yes | **no** | **no** | **never** | Another person, who has not written to HMV. Whoever collects or delivers reads them with the order |
| Street and ward at both ends | 2–160 and 2–80 characters | yes | **no** | **no** | **never** | For the courier alone |
| Value of each line, its currency, where it was made | a sum that can be meant in its currency | yes | **no** | **no** | **never** | For customs alone |
| The customer's own words | up to 300 characters | yes | `Notes`, last | `Notes` | **never** | **Was lost until 2027-01-02** |
| Agreement to be answered | ticked | with its version and the server's time | `Inquiry Processing Consent`, `Consent At`, `Raw Payload` | `Inquiry Processing Consent` | no | The proof of it |
| Leave to write on an app | ticked when an app is chosen | the same | `Messaging Contact Consent` | the same | no | |
| The other person knows; the goods are as described | ticked when they apply | the same | no | no | no | Belongs to the order |
| Leave to send reminders | never ticked in advance | the same | `Raw Payload` | no | no | **Was lost until 2027-01-02.** Without it HMV writes only about this parcel |
| The page, the link that led here, the campaign's own words | lengths and forms (`src/features/trade-desk/visit.js`) | yes | `Source Page`, `Landing Page`, `CTA Source`, `Referrer`, `UTM …`, `Traffic Type` | the same, but `Traffic Type` | HMV's own campaign words alone | Which post brought the customer. The first link of a visit counts: a second one opened in the same tab does not replace it |
| The season the site was in | the server's clock | yes | `Campaign` | no | no | Never a promise of a date |
| The registration code | made by the server | yes | `Reference` | `Reference` | **never** | |
| The key of its link | made by the page | as it is | **no** | **no** | **never** | Whoever has it opens the registration |

**One question, one column** (`contract.js leadOf`, `sheets.js COLUMNS`). Each is written only if the sheet has its header (`TRADE_DESK_DELIVERY.md`, the optional headers):

| Column | U.S. → Vietnam, the sender registers, the recipient pays | Vietnam → U.S., the sender registers and pays |
| --- | --- | --- |
| `Shipping Direction` | `INBOUND_TO_VN` | `OUTBOUND_FROM_VN` |
| `Origin Country Code` | `US` | `VN` |
| `Destination Country Code` | `VN` | `US` |
| `International Market` (the country HMV does this business with, whichever end it is) | `US` | `US` |
| `Requester Role` | `OVERSEAS_SENDER` | `VN_SENDER` |
| `Payer Role` | `VN_RECIPIENT` | `VN_SENDER` |
| `Campaign` (the season the site was in, never a promise of a date) | `TET_2027`, or `REGULAR` after it | the same |
| `UTM …` (the post or the advert that brought them) | as the link had them | the same |

`ORGANISER` is somebody who arranges it for two others. A country HMV does not list is `OTHER` in the codes; its name is in `Origin` or `Destination`.

## Lanes: two directions, each with its own word

From Vietnam, the lanes are those of the gift page: `giftSeason.js` and the tab `Gift Lanes`. To Vietnam they are in `src/data/logistics/parcelLanes.js`. Neither is ever read for the other direction.

### Four questions of a lane

Each is answered by itself, for each direction apart. None follows from another: a lane may take requests without anybody knowing yet whether HMV can supply it, and may have a price and no schedule.

| The question | Who answers it | Where | Until somebody has |
| --- | --- | --- | --- |
| Does HMV take a request about it? | operations | `status`, and the tab's `closed` | yes: a request costs the customer nothing, and promises nothing |
| Can HMV supply it, and so quote on it? | management, once a partner or a contract is there | `supplied` on that lane's line; the tab's word `check` takes it back at once, without a deployment | from Vietnam, yes for the nine (the owner, 2027-01-01); to Vietnam, **no** |
| Is there a schedule? | operations, with who and when | `cutoff` for Tết, `yearRound` for the rest of the year | no, and the page says so |
| Can it be booked? | management: approved prices in force, on a lane with a schedule | the published version (`tariff.js`) | no: the customer asks, and HMV answers |

What a customer meets follows from the four (`rules.js answerOn`, `quote.js laneOf`):

| HMV has | The page | What is sent | `Inquiry Type` |
| --- | --- | --- | --- |
| Approved prices, a supply, a schedule | the price, packages and services; the customer registers alone | a registration | `Parcel Registration` |
| A supply, and no price (or no schedule) | "HMV báo giá" | a request for a quotation | `Parcel Quotation` |
| No confirmed supply | "HMV chưa xác nhận tuyến này", and no word on a price, a schedule or taking the parcel | a request to look into the route | `Parcel Route Inquiry` |
| Stopped | that HMV takes nothing that way now | nothing | none |

`Parcel Status Request` is a fourth thing, a question about a parcel that exists already (`/parcel-status`), and no lead.

| On 2027-01-02 | US | GB | AU | CA | KR | JP | SG | DE | FR | Other countries |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| From Vietnam | quotation¹ | quotation | quotation | quotation | quotation | quotation | quotation | quotation | quotation | route inquiry |
| To Vietnam | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry | route inquiry |

¹ A review copy shows prices for it, from the invented sample. The public site has none for any lane.

This says nothing of freight: its markets are another list (`src/data/logistics/freight.js`), and neither limits the other.

**The campaign and the schedule are two things** (`season.js bothWays`). The Tết campaign is one, for both directions: it is on by the date, `SEASON.on` and operations' row `TET` in the gift lanes' tab, and ends for both at once. The
schedule belongs to each lane of each direction. A parcel from the U.S. to Vietnam is in the campaign, while the page says that HMV looks into the route first, and no more, until its own lane has a partner and a confirmed last handover. After Tết the campaign's words,
its gift wrapping and its counter go, and both directions stay open.

**Proposed, not applied:** a second tab, `Inbound Lanes`, with the same four columns and the same words (`TRADE_DESK_DELIVERY.md`, "What a gift lane takes, and how to stop it").

```csv
Lane,Status,Updated By,Updated At,Country
US,open,,,Mỹ → Việt Nam
GB,open,,,Anh → Việt Nam
AU,open,,,Úc → Việt Nam
CA,open,,,Canada → Việt Nam
KR,open,,,Hàn Quốc → Việt Nam
JP,open,,,Nhật Bản → Việt Nam
SG,open,,,Singapore → Việt Nam
DE,open,,,Đức → Việt Nam
FR,open,,,Pháp → Việt Nam
Others,open,,,Mọi nước khác → Việt Nam
```

- The words: `open` leaves what the site says; `check` says that HMV can no longer be sure it supplies the lane (requests come in, as route inquiries); `full` ends its Tết offer; `closed` stops every request. All of them only narrow.
- The present tab is **not** touched, and no column is added to it: its reader takes every row as the lane from Vietnam, so a row such as `US → VN` there would stop or open the wrong direction.
- The reader is built (`INBOUND_LANES_TAB`, `src/next/inquiry/laneBoard.js`). Without the variable nothing is read and the file decides alone. `/api/gift-lanes` says both, where the page is open: `lanesTab`, and for the lanes to Vietnam `inboundTab` and `inbound`.
- The order matters: the tab first, then the variable on Production, then a new deployment. With the variable and no tab, every lane to Vietnam stops.
- Going back is deleting the variable.

## What is counted

Names and rules: `src/lib/analytics.js`. GA4 and Meta stay off.

| Event | When | Parameters |
| --- | --- | --- |
| `parcel_price_view` | An answer is seen, once per answer | `way`, `country`, `outcome` (`priced`, `confirm`, `route`, `stopped`), `locale` |
| `parcel_package_select` | A package is chosen | `way`, `country`, `package`, `locale` |
| `parcel_service_add`, `parcel_service_remove` | A service is added, or taken out again | `way`, `country`, `service`, `locale` |
| `parcel_registration` | The server recorded an order the customer completed alone. Not a lead | `way`, `country`, `package`, `locale` |
| `generate_lead`, `product` = `parcel-registration` | The server recorded a request HMV has to answer: `route` is `parcel_quotation` or `parcel_route` | `way`, `country`, `route`, `locale` |

One recorded request is one of the last two, never both. A test record is neither. There is no event of a payment, because there is no payment. A question about a parcel is `parcel_status_request`.

- **Customers who finish alone** = `parcel_registration` ÷ `parcel_price_view` with `outcome` = `priced`. **Given up** is the rest.
- **Bought more** = orders with a service ÷ orders, from the store.
- **Difference after weighing** = the final price against the one accepted, once operations record it.

**What the address gives away** (`src/next/Measurement.tsx`, `src/lib/measurementRules.js`, `src/data/linkTags.js`): `way`, `to`, `as`, `from`, the campaign's own words and the step. Never a registration. Where the address is the link to one, nothing is
measured and nothing is cleaned, because cleaning would take the customer's link from them; the page takes it out itself. A visit that began with such a link is not measured until another page is loaded: the browser keeps the first address in a
record that any script can read (found in a real browser on 2027-01-02). So whoever comes back to their registration is in no report, and a parcel they add in the same visit is in the sheet alone. `tests/unit/next/Measurement.parcels.test.js` runs the real measurement against the real journey, both loading orders,
and reads what a provider's script would.

## To try it

`npm run dev`, then `http://localhost:4175/vi/gui-hang-quoc-te`. The tests: `tests/scripts/publish-parcel-tariff.test.js` (the rate card above), `tests/unit/next/parcels/` (prices, refusals, registrations, weighing, the row of each direction),
`tests/unit/features/parcels/` (the journey against the server's own handlers), `tests/unit/next/Measurement.parcels.test.js` (with measurement on), `tests/unit/data/logistics/localities.test.js`; in a browser from the first question to the code,
`tests/next/parcels.local-build.spec.js`, and from the homepage, `tests/next/home.event.desktop.spec.js`. The pictures of the ten states, in both languages and on two screens: `tests/next-visual/visual.spec.js`, "a parcel both ways".
