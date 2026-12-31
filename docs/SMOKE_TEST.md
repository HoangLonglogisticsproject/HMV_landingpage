# Smoke test after a deployment

For whoever releases: on the Preview of the pull request before the merge, and on production right after it. About 30 minutes. A failure in sections 1 to 3 stops the release, or rolls it back (last section).

- **Never send a form on production outside a test session** (section 3): it would be a real lead.
- Test data only: company `HMV TEST – release check`, a role mailbox HMV controls, destination `TEST - ignore`; no real name or number.

## 1. Automatic

| Where | Command | What it checks |
|---|---|---|
| Preview and production | `node scripts/smoke.mjs <base URL>` | GET requests only, nothing is sent: every page of the sitemap (200, its own canonical, one h1, indexable on production only), every redirect in one hop, unknown addresses, the inquiry endpoints, the share image |
| Preview only | `PLAYWRIGHT_BASE_URL=<preview URL> npx playwright test -c playwright.next.config.js` | The whole browser suite, desktop and phone. It sends no inquiry, whatever the Preview has configured ([how](../tests/README.md#no-test-sends-an-inquiry)). It refuses to run against production |

Both read `VERCEL_AUTOMATION_BYPASS_SECRET` for a protected Preview.

## 2. By hand, on a computer and on a phone, nothing sent

Navigation
- [ ] **Our Ecosystems** opens `/ecosystem` in one click. **Our Services** opens a list of exactly four brands: HMV Global AgriTrade, HMV Global Logistics, HMV Global Sourcing, HMV Global Commerce Network. HMV Global AgriTrade opens its own pages beside them (below it on a phone); no page of the brand has a second menu. Neither opens the other, in the header or in the phone's menu.
- [ ] On a tablet held sideways, **Our Services** opens at a tap and closes at a second one, at a tap beside the list and on a brand's page.
- [ ] Each of the four leads to its page. The language switch keeps the page on a brand, a product and an article.

Catalogue
- [ ] `/products` ends on HMV Global AgriTrade, both in a private window and in a browser that has opened it before.
- [ ] HMV Global AgriTrade → its catalogue (`/ecosystem/agri-trade/products`) → a group → a product, and back by the breadcrumb.

Forms
- [ ] Quick RFQ: "Continue" with empty fields names what is missing; the consent is not ticked in advance; "Edit" keeps the answers.
- [ ] With the connection switched off, "Send Request" fails at once, in words, and keeps the answers. Close the page before switching the connection on again.
- [ ] The Trade Desk opens from its button, closes with Escape and gives the focus back; opened again, it still has the answers.
- [ ] A photograph opens and closes on `/activities` and `/packaging-logistics`.

Brand
- [ ] The logo is sharp and unstretched in the header and the footer. (The lower edge of its tagline is cut in the file itself, until HMV supplies the [master artwork](architecture/IMAGE_ASSET_DEBT.md).)
- [ ] `/logistics` begins with the freight quotation, its tagline on the customs part; HMV Global Commerce Network says it is in development.

## 3. The six forms, with test data

On a Preview every record is `TEST` by itself. On production start a test session first, and end it afterwards: [Production smoke test](inbound/TRADE_DESK_DELIVERY.md#production-smoke-test).

| # | Form | Where | Sheet, and what tells the row apart |
|---|---|---|---|
| 1 | Quick RFQ | `/ecosystem/agri-trade#initiate-trade` | Inbound Leads |
| 2 | Trade Desk, a catalogue product | Any page, its button | Inbound Leads, `Inquiry Kind` = `Catalog` |
| 3 | Trade Desk, a product outside the catalogue | `/trade-solutions`; also `/contact?service=sourcing` | Logistics, `Service` = `Supplier Discovery` |
| 4 | Shipments & customs | `/contact?service=logistics` | Logistics, `Service` = `General Logistics Inquiry · <service needed> · <market>` |
| 5 | Route assessment | `/logistics/vietnam-cambodia-consolidation#route-assessment` | Logistics, `Service` = `Vietnam–Cambodia Consolidation` |
| 6 | Partnership assessment | `/ecosystem/commerce-network#request`; also `/contact?service=fulfillment` | Logistics, `Service` = `Commerce Cargo Assessment` |

For each:
- [ ] With a messaging app chosen, the row holds `Messaging Preference`, `Messaging Contact` and `Messaging Contact Consent` = `Yes` (`Not provided` without an app) (when the sheet has these columns); the Telegram message holds the same preference and contact.
- [ ] The Telegram message names the right `Brand`, `Service Category` and `Inquiry Type`; so do the row's `Lead Group`, `Brand`, `Service Category` and `Inquiry Type`, when the sheet has these columns.
- [ ] The page shows a reference, and the sheet has **one** row with that reference and `Record Type` = `TEST`, also after a double click on the button.
- [ ] One Telegram message in the right channel, starting with `TEST — not a lead —`.
- [ ] In the browser's console, `window.dataLayer` holds no `generate_lead` (or is `undefined`).

## 4. Speed

PageSpeed Insights (mobile), three runs of each page, the middle one counts: `/`, `/ecosystem/agri-trade`, `/logistics`, `/trade-solutions`. LCP under 2.5 s, CLS under 0.1. The same pages measured locally, against the site before the redesign: [architecture §11](architecture/NEXTJS_TARGET_ARCHITECTURE.md#11-images-fonts-and-css). For a protected Preview, Lighthouse in a signed-in browser.

## 5. After production

- [ ] Search Console: submit `sitemap.xml`; inspect `/ecosystem/agri-trade/products` and ask for indexing; `/products` is reported as a page with redirect.
- [ ] In the browser's console, after "Request a quotation" on HMV Global AgriTrade and the Trade Desk's button, `window.dataLayer` holds `home_supply_plan_click` and `trade_desk_open` with their `source`. **GA4 receives nothing** until HMV supplies an ID and it is connected: [Analytics](architecture/ANALYTICS.md).
- [ ] LinkedIn Post Inspector on the home page shows the new share image.
- [ ] After 7 and 28 days: 404s and canonicals in Search Console, Core Web Vitals from real visitors.

## Rollback

Vercel → Deployments → the previous production deployment → Promote. Nothing else has to be undone: no data, sheet or endpoint changes with a release of the site.
