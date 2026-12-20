# Landing page architecture

**Next.js 16 (App Router) is the only application framework**: the site is one Next.js app on React 19, deployed to Vercel. The legacy Vite single-page app (React Router, react-helmet-async, `index.html`) was retired; the migration is recorded in `docs/architecture/MIGRATION_ROADMAP.md` and `NEXTJS_TARGET_ARCHITECTURE.md` as history, not as instructions. Vitest remains the unit-test runner (it runs on Vite's transform, so `vite` stays in devDependencies as its peer, configured in `vitest.config.js`); it is not a second website.

Styling is Tailwind 4 (through `@tailwindcss/postcss`) plus the hand-written `src/styles/hmv.css`. Primitives are Radix via shadcn, icons are lucide-react. Pages are server-rendered or prerendered (initial HTML carries the content and the metadata); client components are used only where interaction needs them. Content is static bilingual data in `src/data/`, or, with `CMS_CONTENT=true`, the CMS public API read on the server (`src/next/cms.ts`, `src/next/content.ts`). The homepage Quick RFQ, the Trade Desk, the route assessment, the Contact page and the product-page RFQ submit to the app's own API routes (`app/api/`), which validate, rate-limit the abuse cases and deliver through the configured adapter (the general logistics endpoint only through direct Sheets: any other delivery mode answers 503); an email draft is only a fallback after a failed send.

## Folders

```
app/                   the App Router: route files for English (app/(en)), Vietnamese (app/(vi)) and the page-scoped locales
                       (app/(zh), app/(ko)), app/api (inquiry, route assessment, revalidation), sitemap, robots, the global 404
proxy.ts, next.config.ts  legacy and ?lang= redirects (one hop), noindex header outside production, redirects of collection URLs
src/
  next/                the Next.js layer: metadata (seo.ts), the CMS server transport (cms.ts, content.ts), the inquiry API and its
                       delivery adapters (inquiry/), indexability, and the port implementations (navigation.jsx, image.tsx,
                       inquiry-client.js)
  views/<route>/       <Name>View.jsx (the page body, shared by the English and Vietnamese routes) + sections
    home/sections/     the eight home sections, in render order in HomeView.jsx
    products/          ProductView.jsx (picks the product's page); cassava/ (the procurement page: CassavaProcurement.jsx
                       composes Hero, sections, Quality and Market, which share parts and classes; the Chinese and Korean views, the guides, the
                       scoped chrome), passion-fruit/ (the buyer-segment pages)
  features/<name>/     business functionality used by more than one page or the shell
    cassava/           the supply-evidence film and photographs, the China market share table (MarketShares)
    articles/          EcoNews data access (bundled or CMS public API mappers), ArticleGrid, Tiptap RichText (+ tests)
    pages/             website page copy, bundled or mapped from the CMS public pages API (+ tests)
    inquiries/         Contact (the call-to-action band), CommercialInquiry (the Contact page's two lanes), CorporateInformation, QuickRfq (the fast lane) with HomeQuickRfq (its homepage section, a strip below the hero) and focusQuickRfq(), the safe email-draft builder (+ tests)
    regulations/       Regulations list (insights + regulations pages)
    trade-desk/        HMV Trade Desk: TradeDeskHost (in SiteShell, lazy-loads TradeDesk), openTradeDesk(), rules,
                       validation, follow-up channels (+ tests); delivery: docs/inbound/TRADE_DESK_DELIVERY.md
  components/
    layout/            site chrome: SiteShell, Navigation, Footer, LanguageSwitcher, PremiumLanguageMenu, DetailLayout
    common/            BrandLogo, Lightbox
    ui/                shadcn primitives: business-agnostic, regenerate with the shadcn CLI
  i18n/                the route contract (routes.js: locales, localized paths, redirects, hreflang sets)
  data/                static bilingual content and photo registries: cassava/, passion-fruit/, articles/, logistics/,
                       company/, and at the root what belongs to no one domain (Domains)
  lib/                 generic helpers (cn), the CMS public-API contract and mappers (cms.js)
  styles/              index.css (Tailwind + tokens), hmv.css (imports hmv/*.css, the layout/editorial CSS; architecture/CSS_ARCHITECTURE.md)
  assets/              bundled images (assets/passion-fruit/production/ tracked; private-sources/ local only, never imported)
tests/                 every test, none in src/ or scripts/ (tests/README.md)
  unit/                Vitest unit tests, mirroring src/
  scripts/             Vitest tests of scripts/
  support/, fixtures/  unit-test doubles (router context, the image port without the optimizer, a CMS transport) and data
  next/, next-cms/, next-visual/  Playwright E2E, E2E with the CMS on, visual baselines
```

## Dependency rules

Two layers (`scripts/check-boundaries.js`, run by `npm run lint`): **shared** code (everything in `src/` except `src/next/`) and the **next** layer (`app/`, `src/next/`, `proxy.ts`, `next.config.ts`). The next layer may import shared code; shared code never imports the next layer, a `next/*` or `server-only` package, `process.env` or `fetch`: a secret (the CMS origin, a delivery endpoint) is read only in the next layer, so a client component cannot reach one. Shared code reaches navigation, images and the inquiry endpoint through three ports, `@/lib/navigation`, `@/lib/image` and `@/lib/inquiry` (tsconfig.json `paths`, implemented in `src/next/`). React Router, react-helmet-async, Vite plugins and `import.meta.env` are refused everywhere.

Inside shared code: `views` → `features` → `components` → `lib`; `data` and `i18n` can be used from anywhere. `npm run lint` enforces the direction and the first four rules below, the fourth as far as imports go (no `data/` import; `scripts/check-boundaries.js`). Only views and the route files of `app/` import a view: no other module of `src/` outside `src/next/` does (features, components, `lib`, `data`, `i18n`, `styles`, any folder added later). The checker resolves a folder import to its `index` file (`.js`, `.jsx`, `.ts`, `.tsx`) and reads the leading string of a computed `import()` as a module or, naming none, as the start of a folder path (`'../home' + '/HomeView'`). A view's route is its folder, `views/<route>/`, or a product's own folder, `views/products/<product>/`; a route may import its own sub-routes (`ProductView.jsx` picks the product's page), never the reverse or a sibling, and `views/meta.js` (the page titles) belongs to no route.

- A view never imports another view.
- A feature never imports a view.
- `components/layout` is site chrome and may compose features (the Trade Desk host and the contact CTA).
- `components/ui` and `lib` stay business-agnostic: no `data/`, no copy.
- Inside a view or feature, use relative imports. Across modules, use `@/`.
- There are no import cycles and no unreachable modules. Keep it that way: delete code rather than leaving it unimported. `scripts/check-boundaries.js` fails on an import cycle between files of `src/`, `app/`, `proxy.ts` and `next.config.ts` (static imports, re-exports and literal `import()`, read from the TypeScript AST; a type-only import is erased and is no edge).

## Domains

Code that belongs to one product or business line sits in a folder named after it, in each layer side by side, not in one tree per domain (a domain tree would make the shared data, such as `data/hmv.js`, imported by about 30 files, a deep import from one feature into another).

- The names, spelled the same everywhere: `cassava`, `passion-fruit`, `logistics`, `articles`, `company`.
- `views/products/<product>/`: the product's pages and their parts (`ProductView.jsx` stays at the root of `views/products/` and picks the page). `data/<domain>/`: its copy and registers. `features/<domain>/`: its functionality used by more than one page.
- A route keeps its own folder in `views/<route>/` (`tapioca-market`, `logistics`, `consolidation`, `packaging-logistics`).
- Today golden passion fruit (`views/products/passion-fruit/`, `data/passion-fruit/`) and cassava (`views/products/cassava/`, `features/cassava/`, `data/cassava/`) follow it, and the data of `articles`, `logistics` and `company` is in its folder.
- The root of `data/` keeps what belongs to no one domain, each file for its own reason (not all of it is shared):
  - used across domains: `hmv.js` (the products, photographs and site copy, about 30 importers), `productPhotos.js` (home, products, supply chain, trade solutions, the cassava evidence), `localized.js` (the helper of `productPages.js`, `cassava/cassavaDossier.js` and `passion-fruit/passionFruitPages.js`);
  - `productPages.js`: the product-page registry `ProductView.jsx` and `views/meta.js` look up by id. Today it holds only dried cassava chips: its EN/VI copy, which places the cassava dossier (`cassava/cassavaDossier.js`, the figures and sample results the Chinese and Korean pages read too);
  - the copy of one page that is no product's: `tradeSolutions.js` (the Trade Solutions page), `contactPage.js` (the Contact page; inbound sales, kept apart from `company/`'s corporate facts, see AGENTS.md), `regulations.js` (the Regulations page and the Insights list);
  - `unsupportedClaims.js`: patterns for the tests of the golden passion fruit pages; no production module imports it.
- Data imports: `./x.js` inside a folder, `@/data/<folder>/x.js` (or `@/data/x.js` for the root) across folders, except in a module that plain Node loads (`next.config.ts` through `i18n/routes.js`, the Playwright specs, the mock CMS: `articles/articles.js`, `articles/commercialIntelligenceArticles.js`, `passion-fruit/passionFruitPages.js` and what they import), which imports relatively with the extension (`../cassava/cassavaChinaMarket.js`) because Node has no `@/` alias; `npm run build` fails otherwise. No import cycle between files, of any length. Folders may depend on each other both ways, but only as listed, each with its reason, in `scripts/data-domain-policy.json`: today `articles` → `cassava`, the root → `cassava` and `articles` (through `productPages.js`), `cassava` → the root, `company` → the root and `passion-fruit` → the root, so the root is not a leaf. That file is the enforced contract (`scripts/check-boundaries.js`, `npm run lint`): a dependency between folders it does not list fails, and so does a relative import across folders other than its exact `nodeRelativeImports` (file and specifier) and an entry no import uses any more. A new dependency between folders is added there, with its reason, in a reviewed change.

Deliberately not used:

- **Barrel files** (`index.js` re-exporting a module): an import through one pulls the whole module into the client bundle, and the homepage must not ship the Trade Desk's copy before the desk opens (`tests/next/trade-desk.spec.js`, "no desk code on the homepage").
- **`types/`, `schemas/`, `config/` folders:** shared code is JavaScript (TypeScript only in the next layer and the route files), each validation lives with its feature (`validation.js`), and constants live with the code that uses them.
- **`app/tin-tuc/[slug]` stays outside the locale groups:** it is the link format the CMS admin publishes (`/tin-tuc/<slug>`), a route handler that redirects (308) to `/vi/tin-tuc/<slug>` or `/blog/<slug>` (M-56, `architecture/URL_MIGRATION_MATRIX.md`). Moving it would break links the CMS has already published.

## Routes

Each route has a route file in `app/` (English under `app/(en)`, Vietnamese under `app/(vi)/vi`) that sets the metadata and renders the view below; the Module column names the view.

| URL | Module | Notes |
|---|---|---|
| `/` | `views/home/HomeView` | Section order is defined in `HomeView.jsx`, and is the buyer's journey (the "Homepage journey" note under Behavior). `#initiate-trade` is the Quick RFQ, the strip directly below the hero. |
| `/about` | `views/about/AboutView` | DetailLayout. Copy from `features/pages` (`data/company/about.js`, or the CMS in CMS mode). |
| `/supply-chain` | `views/supply-chain/SupplyChainView` | DetailLayout. Deep links: `#commodities`, `#wind-energy`, `#logistics-capacity`, stage ids. |
| `/trade-solutions` | `views/trade-solutions/TradeSolutionsView` | DetailLayout |
| `/activities` | `views/activities/ActivitiesView` | DetailLayout |
| `/contact` | `views/contact/ContactView` | DetailLayout with no trailing CTA. `?product=` preselects the product. |
| `/insights` | `views/insights/InsightsView` | DetailLayout. EcoNews list (`features/articles`) plus the first 3 regulations, in data order. |
| `/regulations` | `views/regulations/RegulationsView` | DetailLayout |
| `/products/:id` | `views/products/ProductView` (`app/(en)/(site)/products/[id]`) | Body: `views/products/ProductView`, in the site's chrome. Dried cassava chips: the cassava procurement page (`views/products/cassava/CassavaProcurement`, `CassavaProcurementContent`, copy in `data/productPages.js`), its calls to action the HMV Trade Desk (`en_hero`/`en_rfq`, `vi_hero`/`vi_rfq`), no RFQ form. Golden passion fruit: one page per buyer segment (`views/products/passion-fruit/`, copy in `data/passion-fruit/passionFruitPages.js`; the product's own URL is the International Buyers page, Foodservice and Retail are `/products/passion-fruit/{foodservice,retail}`, `PRODUCT_SEGMENTS` in `i18n/routes.js`), the calls to action the Trade Desk and, on the buyer page, the Quick RFQ; see `architecture/PASSION_FRUIT.md`. Other products: DetailLayout; an unknown id shows the "not found" title and the CTA only. |
| `/zh-cn/cassava-chips` | `views/products/cassava/CassavaChinaView` | Next.js only (`app/(zh)`, `<html lang="zh-CN">`). Dried cassava chips in Simplified Chinese for industrial buyers, copy in `data/cassava/cassavaChina.js`: the procurement page (`views/products/cassava/CassavaProcurement`, `CassavaProcurementPage`): its own header and footer (no site navigation; `views/products/cassava/CassavaScoped`) and Tailwind sections (hero, section links, applications, why HMV, evidence, quality with its third-party laboratory evidence, network, process, FAQ, call to action; no report, report image or identification number is public: its "request product quality information" action opens the Trade Desk with source `cassava_quality_request`, and HMV Sales provides the detailed test analysis); the Trade Desk opens in English. |
| `/zh-cn/cassava-chips/:slug` | `views/products/cassava/CassavaGuideView` (`locale` `zh-CN`, shared with the Korean guides) | Next.js only (`app/(zh)`, `<html lang="zh-CN">`). Simplified Chinese buyer guides and dated market updates about dried cassava chips (`data/cassava/cassavaChinaGuides.js`; slugs in `i18n/routes.js` `ZH_CASSAVA_GUIDES`, part of `SCOPED_CONTENT_PAGES`: own canonical, sitemap entry, no hreflang): the article layout in the page-scoped chrome, the Chinese commercial support block, links back to `/zh-cn/cassava-chips`, which links every guide; the Trade Desk opens in English with the entry's source (`zh_procurement_guide`, `zh_quality_guide`, `zh_ethanol_guide`). A market update (`kind: 'market'`) shows its dates, the external data with each original source, then HMV's reading (对采购商意味着什么？); none is published yet. |
| `/ko/tapioca-chips` | `views/products/cassava/CassavaKoreaView` | Next.js only (`app/(ko)`, `<html lang="ko">`). Dried cassava chips as 타피오카 칩 for Korean manufacturers (distilled alcohol and ethanol, feed, starch), copy in `data/cassava/cassavaKorea.js` (the content shape of the Chinese copy): the same procurement page, with its hero panel of what a factory buys (the network figures after the buyer value), a buyer-guides section linking its three guides (after the FAQ) and a market intelligence block linking to `/ko/tapioca-market`; the Trade Desk opens in English. |
| `/ko/tapioca-chips/:slug` | `views/products/cassava/CassavaGuideView` (`locale` `ko`) | Next.js only (`app/(ko)`, `<html lang="ko">`). Korean buyer guides about dried cassava chips (`data/cassava/cassavaKoreaGuides.js`; slugs in `i18n/routes.js` `KO_CASSAVA_GUIDES`, part of `SCOPED_CONTENT_PAGES`: own canonical, sitemap entry, no hreflang): original Korean pages, not translations of the Chinese guides or the EN/VI articles. The same article layout and scoped chrome as the Chinese guides, without the commercial support block; each links back to `/ko/tapioca-chips` (the money page, whose supply keyword they never target) and to the other guides and `/ko/tapioca-market` (market intelligence, linked and never replaced); the Trade Desk opens in English with the entry's source (`ko_procurement_guide`, `ko_quality_guide`, `ko_ethanol_guide`). Claims are the Korean page's own: the Vietnam and Cambodia network, one Intertek-analysed sample as a reference, quality agreed before commitment; no price, minimum order, capacity, lead time or certification. |
| `/ko/tapioca-market` | `views/tapioca-market/TapiocaMarketView` | Next.js only (`app/(ko)`, `<html lang="ko">`). Korean-only procurement intelligence for manufacturers buying tapioca chips, content in `data/cassava/koreaTapiocaMarket.js` (dated signals, each source dated, evidence apart from HMV's reading, freshness from the page's own date); its own canonical, no hreflang; links only to `/ko/tapioca-chips`, no Trade Desk. |
| `/logistics` | `views/logistics/LogisticsView` | Its own hero. Adds its own delayed smooth `#hash` scroll on top of the framework's. |
| `/logistics/vietnam-cambodia-consolidation` | `views/consolidation/ConsolidationView` | B2B less-than-truckload consolidation between Vietnam and Cambodia (copy in `data/logistics/vnCambodiaConsolidation.js`, EN/VI; Vietnamese at `/vi/logistics/vietnam-cambodia-consolidation`): who it is for, when consolidation fits, the consolidator workflow, the corridor and route assessment, the information needed, operational boundaries, FAQ (no FAQPage data), then its route assessment form (`features/route-assessment/RouteAssessmentForm`, the client island, shared with the Contact page's general logistics inquiry). `/logistics` stays the logistics hub and links here from its cross-border section. |
| `/packaging-logistics` | `views/packaging-logistics/PackagingView` | Its own hero |
| `/privacy` | `views/privacy/PrivacyView` | DetailLayout, no trailing CTA. Privacy notice for inquiries (`data/company/privacy.js`); Next.js: `/privacy` and `/vi/privacy`. Linked next to the Trade Desk consent checkbox. |
| `/blog/:slug` | `views/article/ArticleView` (`src/next/article.tsx`, `app/(en)/blog/[slug]`) | Outside the `(site)` layout (see below). A bundled article with a `tradeDesk` source (the dried cassava chips buyer guides) opens the HMV Trade Desk from its call to action with that source (`en_ethanol_guide`…) instead of the quotation link; bundled copy links inline with `[text](path)`. Static mode: a Vietnamese slug redirects to the English canonical slug; an unknown slug goes to `/insights`. CMS mode: slugs are per locale and resolved through `alternates`; unknown slugs show a not-found state (noindex). |
| `/en/*`, `/vi/*` (legacy prefixes) | `proxy.ts`, `i18n/routes.js` | One 308 hop to the canonical URL; see `docs/architecture/URL_MIGRATION_MATRIX.md` (history) and `tests/next/next.spec.js` (the redirect chains). |
| `*` | `views/not-found/NotFoundView` (`app/global-not-found.tsx`) | No site chrome |

English URLs have no prefix and Vietnamese URLs start with `/vi` (with Vietnamese slugs for products and articles). A legacy `?lang=en` or `?lang=vi` takes one 308 hop to the right URL (`proxy.ts`).

## Layout ownership

| Concern | Owner |
|---|---|
| Root layouts, `<html lang>` and fonts | `app/(en)/layout.tsx`, `app/(vi)/layout.tsx`, ... with `src/next/Document.tsx` |
| Shared chrome (nav + footer) | `app/(en)/(site)/layout.tsx`, `app/(vi)/vi/(site)/layout.tsx` → `components/layout/SiteShell` |
| Navigation (desktop + mobile) | `components/layout/Navigation` |
| Footer | `components/layout/Footer` |
| Language switcher | `components/layout/LanguageSwitcher` resolves the site header's languages; `components/layout/PremiumLanguageMenu` (Radix DropdownMenu) draws the menu: flag, self-name, the current language checked |
| Inner-page layout (hero + body + CTA) | `components/layout/DetailLayout` (shared, no head tags); the route file adds the head tags (`generateMetadata`, `src/next/seo.ts`) |
| Blog page chrome | `src/next/article.tsx` (its own SiteShell, outside the `(site)` group — intentional remount) |

## i18n rules

- The language is in the URL: English has no prefix, Vietnamese starts with `/vi`. `i18n/routes.js` is the one contract for localized paths, redirects and hreflang sets (canonical, `<link rel="alternate">`, the sitemap, the language menu and `proxy.ts` all use it), so they cannot disagree.
- A legacy `?lang=en` / `?lang=vi` and the old `/en/…` and `/vi/products/…` forms take one 308 hop (`proxy.ts`, `next.config.ts`); the language links keep the query and the `#hash`.
- All bilingual copy lives in `src/data/` files as `{ en: …, vi: … }` objects. Views receive the page language (`lang`) from the route; the port `@/lib/navigation` localizes links to it.
- **Page-scoped locales.** `LOCALES` stays `['en', 'vi']`. A single page can also exist in another language through `PAGE_LOCALES` in `i18n/routes.js` (today: `/products/dried-cassava-chips` → `zh-CN` at `/zh-cn/cassava-chips` and `ko` at `/ko/tapioca-chips`). Only that page's hreflang set, sitemap entries and language switcher gain the language; the navigation and every other page never link to it. Original content in one language only (today: `/ko/tapioca-market` and the Chinese and Korean cassava guides under `/zh-cn/cassava-chips/` and `/ko/tapioca-chips/`) is listed in `SCOPED_CONTENT_PAGES` instead: its own canonical and sitemap entry, no hreflang, and `?lang=` changes nothing. `localizePath(path, 'ko')` returns the Korean URL for that page and the English URL for any other. No redirect by IP, browser language or geography.

## Shared UI responsibilities

| Component | Responsibility |
|---|---|
| `src/next/seo.ts` | `pageMetadata()`: title (brand appended once), description, canonical, hreflang, Open Graph and Twitter tags, robots (noindex outside production) |
| `components/common/BrandLogo` | HMV logo image; used by Navigation and footer |
| `components/ui/*` | Radix-based shadcn primitives (Button, Dialog, DropdownMenu) — business-agnostic |
| `features/inquiries/inquiry.js` | Email-draft builder: only to the owner-configured commercial mailbox (`hasEmailDraft()`); the fallback after a failed send in the Quick RFQ, the Trade Desk and the shipment form |
| `features/inquiries/QuickRfq` | The Quick RFQ: two steps (requirement: product, destination, volume; contact: company, work email, consent), submission to `POST /api/inquiry`, received state with the reference, retry and email fallback, and the "Need guidance?" handoff to the Trade Desk. `product` fixes the product for a product page. Copy: `quickRfqCopy.js` |
| `features/trade-desk/submission` | What every sender of `POST /api/inquiry` shares (Trade Desk, Quick RFQ): the accepted response, the idempotency key and the rule that a key stands for one exact inquiry |
| `src/next/content.ts`, `src/next/article.tsx` | Server-side content: bundled articles and pages, or the CMS public API when `CMS_CONTENT=true` (cached, revalidated on demand, stale-on-error), as one view shape |
| `data/articles/tradeIntelligenceArticles.js` | The three Trade & Logistics Intelligence guides (PR #48), appended to `data/articles/articles.js` so the homepage's first articles keep their place: general educational copy, hypothetical examples, the organization as author, no cover. `lane` (`'logistics'` or `'agriculture'`, a key of the controlled `LANES` table in `ArticleView`, never a URL from content) makes the closing CTA that lane of the Contact page (`/contact?service=logistics`, or `/contact`, whose default lane is Agricultural Sourcing); the guides do not open the Trade Desk, whose conversation state they must not depend on. The button label is the article's `ctaButton`, which `staticView` maps to the view's `ctaLabel` (read by `ArticleView`). Block shapes in `features/articles/bundled.js` (`ul`, `ol`) |
| `features/articles/ArticleGrid` | EcoNews cards plus loading/empty/error states; used by LatestInsights and InsightsView |
| `features/articles/RichText` | Whitelist renderer for CMS Tiptap JSON (no raw HTML); also renders the bundled articles |
| `features/regulations/Regulations` | Regulation card list; used by InsightsView and RegulationsView |
| `features/scoped-chrome/ScopedChrome` | Header (section links, the language menu when the page has other languages, one action) and footer of the pages outside SiteShell: the Chinese and Korean cassava pages and the Korean market page (one language, no menu) |
| `features/scoped-chrome/ScopedLanguages` | The scoped header's language menu (PremiumLanguageMenu) and the same links hidden in the server HTML, since the menu renders them only while it is open. A module of its own, passed to ScopedHeader, so a page in one language ships no menu code |
| `features/cassava/SupplyEvidence` | `SupplyEvidenceGallery`: the cassava supply-evidence photographs (`data/cassava/cassavaEvidence.js`), each opening larger in `SupplyEvidencePreview` (`components/common/Lightbox`); used by the cassava procurement page in every language (CassavaProcurement: EN/VI, Chinese, Korean) |
| `features/cassava/SupplyEvidenceFilm` | The HMV Supply Evidence film (`data/cassava/cassavaFilm.js`, episode 01 on YouTube) above those photographs: a click-to-play facade (a client component given one language, `filmFor`). The page loads the local poster and nothing from YouTube; a click swaps one `youtube-nocookie.com` iframe into the same 16:9 frame, and a chapter reloads it at its second (the `start` parameter: no IFrame API). A link to YouTube is always there and nothing else on the page depends on the film. Its poster is an approved asset (`scripts/approved-assets.json`) |
| `features/trade-desk/TradeDeskHost` | Mounted once in SiteShell: listens for `openTradeDesk()`, records the first-touch visit, loads `TradeDesk` on the first open (with an error boundary and retry) |
| `features/trade-desk/TradeDesk` | The HMV Trade Desk dialog: the conversation (product, destination, volume), the route (quotation or Customer Service), the inline contact card, submission to `POST /api/inquiry` (`@/lib/inquiry`), sent state and optional follow-up links |

## Behavior that is easy to break

- **Layout persistence.** The `(site)` layouts keep `SiteShell` mounted across the standard routes, so expanded nav submenus and an open Trade Desk conversation survive navigation. `/blog/[slug]` and `/vi/tin-tuc/[slug]` sit outside the group and render their own `SiteShell`, so entering an article remounts the chrome, including the Trade Desk host. The 404 and the page-scoped Chinese and Korean pages have their own chrome.
- **Scroll.** Next.js restores scroll and scrolls to a `#hash` target itself; the logistics pages add their own delayed smooth `#hash` scroll, and the article back button returns to the previous page or the overview (`useGoBack` in the navigation port).
- **HMV Trade Desk.** The commercial interaction surface (the earlier simulated support chat is no longer part of the runtime UI). Calls to action open it with `openTradeDesk()`, a window event; there is no shared state. It submits real inquiries: `POST /api/inquiry` validates them and delivers them server to server through the configured adapter: the n8n webhook (`INQUIRY_DELIVERY=webhook`) or directly the Google Sheets lead sheet (`sheets`, `sheets+webhook`; `src/next/inquiry/sheets.js`) with a Telegram notification of each newly stored lead as the only automated Sales notification (`src/next/inquiry/telegram.js`; no email service), the CMS being an optional future system of record (docs/inbound/TRADE_DESK_DELIVERY.md). It shows "sent" and the reference only after the server accepted the inquiry; otherwise it offers a retry and an email draft.
- **Route assessment.** The consolidation page's form posts to `POST /api/route-assessment` (Next.js) through the same inquiry port, inquiry service and delivery adapter as the Trade Desk (`src/next/inquiry/route-assessment.js`, validation in `features/route-assessment`), with its own validation and a record in the Trade Desk record's shape (`product`/`service`: `Vietnam–Cambodia Consolidation`, `source.cta`: `en_route_assessment`/`vi_route_assessment`), sent on the same webhook as commodity inquiries; n8n routes `service.id === "vietnam-cambodia-consolidation"` to the separate Consol pipeline (its own sheet and deduplication table), everything else to the Agricultural Trade pipeline. With the CMS adapter (optional, future) it answers 503 (the CMS contract takes commodity inquiries only) and the form offers the email draft. It says "sent" only after a 201.
- **Quick RFQ (fast lane) and Trade Desk (assisted lane).** One lead pipeline, two ways in. The homepage `#initiate-trade` section is the Quick RFQ: for a buyer who knows what they need, three answers (product, destination, volume), then company, work email and consent. It builds the Trade Desk's inquiry (`toInquiry`), checks it with `validateInquiry`, keys it with `withKey` (an exact retry keeps the key, a changed inquiry takes a new one, a 409 drops it) and posts it with `sendInquiry`: the same endpoint, validation, delivery adapter and n8n webhook; no second backend. It says "received" with the reference only after a 201, and a failure keeps the details and offers "Try again" and, only then, the email draft. "Need guidance?" opens the Trade Desk with the product, destination and volume already typed (`openTradeDesk({ product, destination, volume })`; the desk starts a conversation with them as answers and asks only what is missing). Analytics: `quick_rfq_*` events and `generate_lead` with `source: 'quick_rfq'`, categorical values only. The Quick RFQ requires a work email because the inquiry contract does; email-or-WhatsApp-only would be a contract change.
- **Homepage journey (PR #39, layout PR #40).** The buyer should not have to read the company's story before finding how to buy, so `HomeView` orders the page: the hero → the Quick RFQ strip → Core Commodities → a short proof strip (`TrustStrip`: the four commitments the page already stated, moved out of `GlobalReach`, with the site's own "Built around the buyer." heading; no figure, name or certification) → Value Journey → In Action → Global Reach → EcoNews → `FinalCta`, a reminder of the two lanes and not a second form. There are no testimonials: the placeholder reviews (`PartnerCommunity`) were removed, and a section of real, consented ones would be new content (audit C-01). The hero and the Quick RFQ have separate jobs: the hero is the company, its photography and its two lanes (`CinematicHero`, no form in it, none over its photograph); the Quick RFQ is the **one** instance of `QuickRfq`, a section of its own directly below the hero (`HomeQuickRfq`, `#initiate-trade`) that rises over the hero's own bottom padding by a few pixels (32 px on a desktop, 16 px on a phone) so the two read as one, clear of the photograph and the ship. It is a compact horizontal strip on a desktop (`strip`: the intro, product, destination, volume with its unit and Continue in one row from 1240 px; the intro above and the four controls in a row from 1000 px; two columns from 641 px) and a card below the photograph on a phone (copy, lanes, photograph, card; the phone photograph is 280 px tall and its `sizes` slot 365 px, so Lighthouse's phone takes the 640w candidate: §11 of the Next.js target architecture); the second step becomes a wider two-column card and the received state a short row, in the same instance, so state survives every resize (tested). The photograph's stage, `sizes`, `loading="eager"` and `fetchPriority="high"` are unchanged (the measured LCP trade-off in architecture §11). The hero's primary lane, "Get Supply Proposal", does not open the desk: it calls `focusQuickRfq()` (`features/inquiries/focus.js`), a window event QuickRfq listens for, as `openTradeDesk()` is for the desk; the form scrolls into view only if the control the buyer is going to is not (centred when it fits the screen, so the hero stays in sight above the strip; at its top when it is taller), then focuses it (the first question, the contact step or the received state), never on page load, never remounting or resetting. The secondary lane, "Need guidance? Ask HMV Trade Desk", opens the desk (`home_hero_assisted`). The form's own "Need guidance?" row (`guidance="started"`) is not shown until the buyer has answered something, so the first screen has one Trade Desk call to action; from then on it is "I started and need help": it opens the desk with the product, destination and volume typed. `StickySupplyCta` is a phone-only button (≤ 600 px, the site's phone breakpoint; not a tablet) at the bottom edge, shown only once the form is above the viewport, hidden while the form is ≥ 15 % in view and from `FinalCta` on; it is `hidden` in the HTML, fixed (no layout), animated only with `motion-safe`, and safe-area aware. It reads the form's geometry once per frame while the page scrolls (a passive listener, no polling) rather than using an `IntersectionObserver`, which reports only edges and would miss a jump past a form it never intersected (a landscape phone, End, an anchor). Analytics: `home_supply_plan_click` with `source` `hero` | `final` | `sticky` (a click is not a lead); the desk's own `trade_desk_open` counts the assisted lane.
- **Email draft fallback.** After a failed send the forms keep the answers and offer a retry; they offer a mailto draft (`features/inquiries/inquiry.js`) only when a valid commercial mailbox is configured (`NEXT_PUBLIC_HMV_SALES_EMAIL`), and never to the management contact. A draft is never counted as an inquiry.
- **SEO.** `src/next/seo.ts` writes every head tag from the route contract; `app/sitemap.xml` and `app/robots.ts` are generated; the Organization and WebSite JSON-LD are in the home routes and Article JSON-LD in `src/next/article.tsx`. A non-production deployment is noindex by header and meta (`src/next/indexability.js`).

## Adding things

- **New route:** create the shared body `views/<route>/<Name>View.jsx` and its title in `views/meta.js`; add the two route files (`app/(en)/(site)/<route>/page.tsx`, `app/(vi)/vi/(site)/<route>/page.tsx`) and the key path to `PAGES` in `i18n/routes.js`. Then update the nav/footer links; the sitemap is generated.
- **New product:** add it to `products` in `data/hmv.js` (`id`, `en`, `vi`, `subEn`, `subVi`, `category`, and `specs`, a list of `'English / Vietnamese'` strings that `ProductView.jsx` splits on ` / `), its Vietnamese slug to `PRODUCT_SLUG_VI` in `i18n/routes.js`, the names a buyer may type for it to `PRODUCT_NAMES` in `features/trade-desk/rules.js` (so the Trade Desk recognizes it), and its photograph to `data/productPhotos.js` (the image file in `scripts/approved-assets.json`). That is the generic product page at `/products/<id>` and `/vi/san-pham/<slug>`, with no new route file; the sitemap and hreflang follow the route contract. A page of its own goes in `views/products/<id>/`, chosen in `ProductView.jsx`, with its copy in `data/<id>/` (see Domains). Buyer-segment pages: declare them in `PRODUCT_SEGMENTS`; the `[segment]` route files then pass `segment` to `ProductView` and to `productMeta`, so `ProductView.jsx` must send the product to a view that takes `segment` and `productMeta` in `views/meta.js` needs a branch returning each segment's title and description (as golden passion fruit does with `PassionFruitView` and `passionFruitMeta` from `data/passion-fruit/passionFruitPages.js`).
- **Inner page:** wrap the view in `<DetailLayout lang {...<name>Meta(lang)}>`; the route file sets the head tags with `pageMetadata`.
- **Framework rules:** shared code imports links and router hooks from the port `@/lib/navigation` only, never from `next/*`; `npm run lint` enforces the layer rules (`scripts/check-boundaries.js`).
- **New section:** if only one page uses it, put it in that page's folder. If it is business-specific and used by two or more pages, put it in `features/<name>/`. If it is generic UI, put it in `components/ui/`.
- **Styles:** new UI uses Tailwind CSS 4 utilities; CSS that a component genuinely needs goes into a small colocated CSS Module, and `index.css` keeps only truly global styling (`docs/architecture/CSS_ARCHITECTURE.md`). `hmv.css` is the legacy global stylesheet with no scoping, split into ordered modules to be migrated feature by feature. Keep its class names stable; renaming a class silently unstyles markup.

## Checks

- `npm run dev` / `npm run build` / `npm run start`: Next.js on port 4175 (`next dev -p 4175`, `next build`, `next start -p 4175`). `npm run build` must pass before any commit. There are no other application commands: the Vite scripts are gone.
- `npm run lint`: ESLint, the layer boundaries, import cycles and data-domain dependencies (`scripts/check-boundaries.js`, `scripts/data-domain-policy.json`), the stylesheet entry (`scripts/check-css-entry.js`) and the protected assets (`scripts/check-protected-assets.js`). `npx tsc --noEmit` is the type-check (CI runs it after the build, which writes the route types).
- `npm test`: Vitest unit tests (`tests/unit/`, mirroring `src/`, and `tests/scripts/`; a test left in `src/` or `scripts/` would never run, so `npm run lint` refuses one), configured in `vitest.config.js`: the three ports resolve to their Next.js implementations (the image port without the optimizer, `tests/support/image.jsx`), static image imports have the `{ src, width, height }` shape, `tests/support/TestRouter.jsx` provides the App Router contexts. `npm run test:coverage` writes `coverage/lcov.info` for SonarQube.
- `npm run test:e2e`: builds (`scripts/build-for-e2e.mjs`: `next build` with the `NEXT_PUBLIC_HMV_*` commercial channels cleared, whatever the shell or an `.env.local` holds; the production build is unchanged), then the Playwright suite of the site (`tests/next/`, port 4175, desktop and phone). `npm run test:e2e:cms`: the CMS-enabled build against a mock CMS (`tests/next-cms/`), then the stale-on-error suite. `npm run test:visual`: the visual baselines (`tests/next-visual/`), Linux only: CI's `visual` job runs them in the pinned Playwright image.
- `package-lock.json`: regenerate it on Linux (CI, or Docker `node:24.18.0`: `npm install --package-lock-only`). npm on Windows leaves out `@emnapi/core` and `@emnapi/runtime` (optional dependencies of the wasm builds of `sharp` and Tailwind's oxide), and `npm ci` on Linux then fails.
- Deployment and rollback: Vercel builds with `vercel.json` (`framework: nextjs`, `npm run build`). To roll back, promote a previous Vercel deployment, or revert the commit on `main` (a new, fast-forward commit; never a history rewrite or a restore of a contaminated revision) and let Vercel build it. There is no second frontend to fall back to.

---

## Known technical debt (prioritized)

### P1 — High impact, low risk to fix

| Item | Detail |
|---|---|
| **Global `hmv.css` (24 modules, about 6,000 lines)** | One global stylesheet with no scoping, now split into ordered modules without changing the cascade (Phase 1, `docs/architecture/CSS_ARCHITECTURE.md`). Renaming any class silently breaks markup. It still mixes design tokens, layout utilities, component-specific rules and page-specific overrides, with duplicate selectors across modules. To be migrated to Tailwind utilities feature by feature (Phases 2 and 3 in `CSS_ARCHITECTURE.md`). |
### P3 — Low urgency

| Item | Detail |
|---|---|
| **ESLint baseline warnings (4)** | `no-unused-vars` in three shadcn UI files (the generated `import React`) and `react-refresh/only-export-components` in `components/ui/button.jsx` (it also exports `buttonVariants`). Generated code; no effect at runtime. |

---

## Business content issues (do not fix without data confirmation)

These are **documented observations only**. They require product/business validation before any change:

| Issue | Detail |
|---|---|
| **Inconsistent hotline numbers** | Different hotline numbers appear in different sections (Navigation, Footer, Contact page). Confirm the canonical number with the business before normalizing. |
| **Unverified certification claims** | Pages reference certifications (e.g. ISO, export certificates). These claims have not been cross-referenced with current certificate validity. |
| **Email-draft fallback** | The Contact page, the Quick RFQ, the Trade Desk and the shipment forms all submit for real; the email draft appears only after a failed send and only when an approved commercial mailbox is configured. |
