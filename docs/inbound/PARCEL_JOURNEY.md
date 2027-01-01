# International parcels, both ways: how a customer registers one

`/international-parcels` (`/vi/gui-hang-quoc-te`), in HMV Global Logistics. An individual sends a parcel from Vietnam or to it, sees what it costs, and
registers it without anybody at HMV, where the lane and the goods allow it. Where they do not, the same form asks HMV for a quotation, once.
Company cargo is not here (`/contact`, service `logistics`), and the Tết gift page (`/send-gifts-from-vietnam`) stays as it is.

**State on 2027-01-01: a trial, closed on the public site.** The page is *prepared* (`src/next/pageOpen.ts`): a local build and a Vercel Preview show it, and
on Production the page and its two endpoints answer 404 and nothing links to them. Its prices are an invented example, its registrations stay in the
memory of the trial's server, and it sends nothing to a sheet, a channel, a carrier or a bank.

## The way of a parcel

1. **The parcel** (`features/parcels/ParcelForm.jsx`, `rules.js`): the direction, the country at the other end, the place at each end, the goods line by line, why it is sent,
   the weight and the three sides of the closed box. No name and no phone number. One registration is one parcel.
2. **The service** (`ServiceStep.jsx`): `POST /api/parcel-quote` answers with one of three (`src/next/parcels/quote.js`):
   - `priced`: the packages that take this parcel, each with its price or "HMV báo giá", those that do not and why, the services that can be added, the fees that may come later,
     until when the price holds, and how the charged weight came about;
   - `confirm`: a person at HMV prices it, and why. The page says "HMV báo giá", never 0 đồng;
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
| `AWAITING_CUSTOMER_APPROVAL` | HMV's scale says more than the customer agreed to pay. The parcel waits for a yes |
| `PRICE_CONFIRMED` | Weighed, and the price is final |
| `DECLINED_BY_CUSTOMER` | The customer does not send it at the new price |

The last three are **played on a review copy alone** ("When HMV's scale says something else"). The states after them belong to operations and have no data here. **Proposed**, for the system that will hold them:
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
| A lane without prices: every lane but the example's, and every parcel to Vietnam | HMV quotes | A published version for the lane |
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

The link to a registration is `…/gui-hang-quoc-te?to=us#<code>.<key>`. The key is behind the `#`, which browsers send to nobody; the page sends it in a header, so it is in no log of addresses.
Whoever holds the link sees the state, the two places, the services, the total and what the scale said, never a name, a number, an address, the goods or a word the customer wrote (`contract.js viewOf`).

## The words of an address

| Word | Values | Meaning |
| --- | --- | --- |
| `way` | `in`; left out: from Vietnam | The direction. An old link without it is one from Vietnam |
| `to` | a country's code, `other` | The country at the other end, either way |
| `as` | `sender`, `family` | Who the visitor is |
| `from` | `home_destination`, `home_family`, `logistics`, `menu`, `gifts` | The button that led here. **Never the direction** |
| `utm_*` | | Kept as they came |
| `#service`, `#confirm`, `#<code>.<key>` | | The step, so that Back goes one step back |

On a review copy alone: `at=2027-02-10T09:00` (Vietnam time) shows another day; `closed=KR,JP` stops lanes from Vietnam and `closedIn=US` lanes to it.

The parcel and the choice are kept in this tab (`journey.js`), so Back, a reload and the other language keep them. The order names people: it is in the page's memory alone and is gone with it.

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
| Cost of a payment, VAT | `fee`, `vat` |
| Exchange rate, fuel | `fx` by currency, with its end; `currency` of a package, a surcharge, a service or a fee; `fuel` of a package |
| Validity | `from`, `until` of the version, of a package, of an exchange rate, of a promotion. The earliest wins |
| Country, zone, postal code, direction | `lanes` (`out-US`, `in-US`), `zones` by `zips`, `regions` or `areas` |
| Weight and volume | `divisor`, and the rows themselves: their steps are the rounding |
| Surcharges, services, later fees | `surcharges`, `addOns`, `fees`, each with `cost` and `price`. Several lines of one service: a price for each group of `areas` |

Faults: `belowLeast`, `promotionBelowLeast` (each with the least price that would do), `falls` (a heavier parcel cheaper than a lighter one), `badRow`, `unknownZone`, `expired`, `noExchangeRate`,
`daysUnconfirmed`, `noPolicy`, `noPeriod`, `bearsTooMuch`, and `notStandard`: a price for goods that come back (RTO) is no price for a parcel somebody books.

An example, **every figure invented** (the tests read it here):

```json
{
  "version": "EXAMPLE-2027-02", "sample": true, "from": "2027-02-01T00:00:00+07:00", "until": "2027-03-01T00:00:00+07:00", "holds": 24, "bears": 20000, "fee": 0.02,
  "fx": { "USD": { "rate": 20000, "until": "2027-02-20T00:00:00+07:00" } },
  "lanes": {
    "out-US": {
      "vat": 0.1, "keeps": { "part": 0.1, "least": 100000 },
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

1. HMV approves a rate card: each lane and direction, the packages that exist with their benefits, the time in transit and from when it counts, VAT, what is included, pickup by area. The command above refuses a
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
4. **The lane is confirmed by operations**, with who and when (`giftSeason.js` from Vietnam: `yearRound: true`, or `status: 'open'` with its last handover; `parcelLanes.js` to it). On a real version a lane that
   is not makes every parcel wait for a person (`laneCheck`), whatever its prices. All nine are unconfirmed on 2027-01-01.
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
| `Service Category` / `Inquiry Type` | `International Parcels` / `Parcel Registration`, or `Parcel Quotation` when HMV has to answer |
| `Origin`, `Destination` | both places, in the direction of the parcel |
| `Volume` | weight and sides |
| `Requirements` | the items, the package, the services, the total shown or "None: HMV prices it", why it has to be looked at, who pays |
| `Notes` | `PARCEL REGISTRATION · REGISTERED_AWAITING_HANDOVER · VN → US · registered by the sender` |
| `CTA Source` | `home_event_destination`, `home_event_family`, `logistics_parcels`, `menu_parcels`, `gifts_parcels`, or `parcels_page` |

The other people, their addresses and the declared value stay with the order.

## Lanes: two directions, each with its own word

From Vietnam, the lanes are those of the gift page: `giftSeason.js` and the tab `Gift Lanes`. To Vietnam they are in `src/data/logistics/parcelLanes.js`, all nine "HMV answers first" today.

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

- The present tab is **not** touched, and no column is added to it: its reader takes every row as the lane from Vietnam, so a row such as `US → VN` there would stop or open the wrong direction.
- The reader is built (`INBOUND_LANES_TAB`, `src/next/parcels/situation.js`). Without the variable nothing is read and the file decides alone.
- The order matters: the tab first, then the variable on Production, then a new deployment. With the variable and no tab, every lane to Vietnam stops.
- Going back is deleting the variable.

## What is counted

Names and rules: `src/lib/analytics.js`. GA4 and Meta stay off.

| Event | When | Parameters |
| --- | --- | --- |
| `parcel_price_view` | An answer is seen, once per answer | `way`, `country`, `outcome` (`priced`, `confirm`, `stopped`), `locale` |
| `parcel_package_select` | A package is chosen | `way`, `country`, `package`, `locale` |
| `parcel_service_add`, `parcel_service_remove` | A service is added, or taken out again | `way`, `country`, `service`, `locale` |
| `parcel_registration` | The server recorded an order the customer completed alone. Not a lead | `way`, `country`, `package`, `locale` |
| `generate_lead`, `product` = `parcel-registration` | The server recorded a request HMV has to price | `way`, `country`, `route`, `locale` |

One recorded request is one of the last two, never both. A test record is neither. There is no event of a payment, because there is no payment. A question about a parcel is `parcel_status_request`.

- **Customers who finish alone** = `parcel_registration` ÷ `parcel_price_view` with `outcome` = `priced`. **Given up** is the rest.
- **Bought more** = orders with a service ÷ orders, from the store.
- **Difference after weighing** = the final price against the one accepted, once operations record it.

**Before measurement is switched on**, the list of words an address may pass on (`src/data/linkTags.js`, which comes with pull request 68) needs `way`: `in`, and for `from`: `menu`, `gifts`. The rest is in it already.

## To try it

`npm run dev`, then `http://localhost:4175/vi/gui-hang-quoc-te`. The tests: `tests/scripts/publish-parcel-tariff.test.js` (the rate card above), `tests/unit/next/parcels/` (prices, refusals, registrations, weighing),
`tests/unit/features/parcels/` (the journey against the server's own handlers), `tests/unit/data/logistics/localities.test.js` and, in a browser from the first question to the code, `tests/next/parcels.local-build.spec.js`.
