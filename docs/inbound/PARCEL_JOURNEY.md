# International parcels, both ways: how a customer registers one

`/international-parcels` (`/vi/gui-hang-quoc-te`), in HMV Global Logistics. An individual sends a parcel from Vietnam or to it, sees what it costs, and
registers it without anybody at HMV, where the lane and the goods allow it. Where they do not, the same form asks HMV for a quotation, once.
Company cargo is not here (`/contact`, service `logistics`), and the Tết gift page (`/send-gifts-from-vietnam`) stays as it is.

**State on 2027-01-01: a trial, closed on the public site.** The page is *prepared* (`src/next/pageOpen.ts`): a local build and a Vercel Preview show it, and
on Production the page and its two endpoints answer 404 and nothing links to them. Its prices are an invented example, its registrations stay in the
memory of the trial's server, and it sends nothing to a sheet, a channel, a carrier or a bank.

## The way of a parcel

1. **The parcel** (`features/parcels/ParcelForm.jsx`, `rules.js`): the direction, the country at the other end, the place at each end, the goods line by line, the weight and
   the three sides of the closed box. No name and no phone number. One registration is one parcel.
2. **The service** (`ServiceStep.jsx`): `POST /api/parcel-quote` answers with one of three (`src/next/parcels/quote.js`):
   - `priced`: packages with a price, the services that can be added, until when the price holds, and how the charged weight came about;
   - `confirm`: a person at HMV prices it, and why. The page says "HMV báo giá", never 0 đồng;
   - `stopped`: HMV does not take it, and why. There is no way on but to correct the parcel. The same rules apply under every country, "another country" included.
3. **The order** (`OrderForm.jsx`, `contract.js`): who registers, who sends, who receives and who pays are four answers. Only what this order needs is asked. A value that
   cannot be meant in its currency (60 đồng) is asked again, because customs reads it.
4. **The registration** (`Registration.jsx`): `POST /api/parcel-registration` prices the parcel again, with the lanes, the season and the clock of that moment. It records the order only if the
   total is the one the customer saw. Otherwise the customer sees the new price and agrees again.

A request sent twice, or again after a lost answer, has the same key and gets the same code (`store.js again`). A code is given only for what is recorded.

| Recorded state | Meaning |
| --- | --- |
| `REGISTERED_AWAITING_HANDOVER` | Everything is there, at a price the customer accepted. Nothing is booked, paid or received |
| `AWAITING_HMV_PRICE` | HMV owes a quotation |

The states after these belong to operations and have no data here yet. **Proposed**, for the system that will hold them: `RECEIVED` → `REWEIGHED_AWAITING_CUSTOMER` (only when
the price changes: the parcel waits for a yes) → `CONFIRMED` → `PAID` → `DEPARTED` (the courier's number exists from here on) → `DELIVERED`; and for a quotation `QUOTED` →
`ACCEPTED`, or `EXPIRED`.

### Three codes

| Code | Looks like | What it is |
| --- | --- | --- |
| Inquiry reference | `HMV-2027-XXXXXX` | A question to HMV, from every other form of the site |
| Registration code | `HMV-P-2027-XXXXXX` | A registered parcel, or a request to price one. Never a tracking number |
| Tracking number | the courier's | Exists once the parcel has been handed over. The site has no source of it |

`/parcel-status` tells them apart (`src/features/parcel-status/contract.js`).

The link to a registration is `…/gui-hang-quoc-te?to=us#<code>.<key>`. The key is behind the `#`, which browsers send to nobody; the page sends it in a header, so it is in no log of addresses.
Whoever holds the link sees the state, the two places and the total, never a name, a number, an address or a word the customer wrote (`contract.js viewOf`).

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

## The price

`src/next/parcels/tariff.js` describes a version: from when until when, how many hours a quotation stands, and lanes by direction and country. A lane has the goods it prices by itself, packages, surcharges by postal code, and services with
the areas where their price holds. A package has its least price, its rates by region and **its own volume divisor**: each carrier has one, so the same box may be 2 kg to one and 2.5 kg to another. The rows of its rates are its steps of weight, and the
last is the heaviest parcel it prices. **No lane is read for the other direction.**

Before a price is shown, the server looks at the lane, the goods, the size, the address and the words of the items, then checks each price: known, not below its floor, and above its cost by the margin asked. A price that fails is not shown, and the parcel goes to
`confirm`; the log names the lane and the version, never a figure. No answer carries a cost, a floor or a margin.

The sample in the repository is **invented, its costs too**, and is used on review copies alone (`service.js tariffsOf`). 2 kg, 30 × 20 × 20 cm to the U.S.: 1.000.000 / 1.500.000 / 2.000.000 đồng; Priority with pickup and Tết wrapping is
1.750.000; 2 kg in a box of 40 × 30 × 25 cm is charged as 5 kg with the sample's divisor of 6000.

### Before real prices

This repository is public: no real tariff, cost or margin may ever be in it, in a commit, a test, a log or a picture.

1. HMV approves a retail tariff: each lane and direction, the packages that exist with their benefits, the time in transit and from when it counts, VAT in the price or not, what is included, pickup by area.
2. It is kept in a private place the server alone can read (a private database table, or an encrypted file whose key is in the hosting's settings), in the shape above. `tariffsOf` reads it there. This is the one function to change.
3. Every price is checked against its cost when a version is loaded, not when a customer asks: each step of weight, no total that falls as the weight rises.
4. Somebody signs each version: who, when, from, until.

### Before real registrations

1. **A database** with the idempotency key unique, in place of `trialStore` (`storeOf` in `store.js`): the trial's memory is lost with the server, and two servers do not share it. Until then Production answers 503, never a code.
2. **The privacy notice and the agreements**, in both languages. The draft is on the privacy page of a review copy and in the form (`order.data` in `src/data/logistics/parcels.js`). Once it is approved: move it into `src/data/company/privacy.js`, take a new date for `PARCEL_CONSENT`.
3. **Where a parcel is handed over:** the addresses and hours in Vietnam. Without them the customer still waits for a call, which is the step this page is to save.
4. The row and the message below, once HMV has agreed to them.
5. The path in `PAGES` (`src/i18n/routes.js`), which opens the page, its links and its place in the sitemap.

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
- **Difference after weighing** = the final price against `total`, once operations record it.

**Before measurement is switched on**, the list of words an address may pass on (`src/data/linkTags.js`, which comes with pull request 68) needs `way`: `in`, and for `from`: `menu`, `gifts`. The rest is in it already.

## To try it

`npm run dev`, then `http://localhost:4175/vi/gui-hang-quoc-te`. The tests: `tests/unit/next/parcels/` (prices, refusals, registrations), `tests/unit/features/parcels/`, `tests/unit/data/logistics/localities.test.js` and, from the first question to the code,
`tests/next/parcels.local-build.spec.js`.
