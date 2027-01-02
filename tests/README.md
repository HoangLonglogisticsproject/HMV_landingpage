# Tests

The site is one Next.js app; every test targets it. (The retired Vite frontend had its own Playwright suites; what they asserted that the Next.js suites did not is ported, see "Coverage of the retired suites".)

## Layout

Every test lives here; `src/` and `scripts/` hold production code only (`scripts/check-boundaries.js` refuses a `*.test.*` file or a `fixtures/` folder there, since Vitest collects only this folder).

```
tests/
  unit/         Vitest unit tests, mirroring src/ (tests/unit/features/trade-desk/TradeDesk.test.js tests src/features/trade-desk/TradeDesk.jsx)
  scripts/      Vitest tests of the repository scripts (scripts/check-*.js, build-for-e2e.mjs, the npm scripts) and of the test settings (no-delivery.test.js)
  support/      e2e.js (`test` and `expect` of every Playwright spec) and the unit-test doubles: TestRouter.jsx, image.jsx, cmsTransport.js, dom.js (what jsdom lacks and Radix needs; no network)
  fixtures/     unit-test data: articles/cms-article.json (a real CMS article), route-assessment/assessment.js
  next/         Playwright E2E of the site
  next-cms/     Playwright E2E with the CMS on, and its mock CMS
  next-visual/  Playwright visual baselines (Linux only)
```

A unit test imports the code under test with `@/…` (the same alias as the app) and a double or a fixture by a relative path.

## Test stack

| Layer | Tool | Command |
|---|---|---|
| Unit (inquiry/RFQ logic, CMS mappers, rich-text renderer, views, the Trade Desk, the Next.js adapters: `tests/unit/`; the repository scripts: `tests/scripts/`) | Vitest (Node; jsdom for React), `vitest.config.js` | `npm test`, `npm run test:coverage` |
| E2E of the site, desktop and phone (`tests/next/`) | Playwright (Chromium), `playwright.next.config.js` (the default configuration) | `npm run test:e2e` |
| E2E with the CMS on, against a mock CMS (`tests/next-cms/`), then the stale-on-error suite | Playwright | `npm run test:e2e:cms` |
| Visual baselines (`tests/next-visual/`), Linux only | Playwright in the pinned image | `npm run test:visual`; CI job `visual` |
| Lint, layer boundaries, stylesheet entry, protected assets | ESLint flat config and `scripts/check-*.js` | `npm run lint` |
| Type-check | TypeScript | `npx tsc --noEmit` (after a build) |

## Running tests

```bash
npm ci
npm test                     # unit tests
npm run test:e2e             # builds (next build), serves it on 4175, runs tests/next/
npm run test:e2e:cms         # rebuilds .next with CMS_CONTENT=true against a mock CMS (port 4400), then with a 2 s revalidation interval
```

`npm run test:e2e:cms` replaces `.next`, so run it last. Against a hosted preview: `PLAYWRIGHT_BASE_URL=<preview URL>` (plus `VERCEL_AUTOMATION_BYPASS_SECRET` for a protected deployment); these are preview acceptance tests and refuse to run against the production domain. `*.local-build.spec.js` files read this machine's build and are not collected against a preview. `*.desktop.spec.js` runs in the desktop project (1280×720) only, `*.mobile.spec.js` in the phone project (375×667) only, the rest in both.

### No test sends an inquiry

Nothing automated may reach Google Sheets, Telegram, the webhook or the CMS. An inquiry leaves the site only through a delivery adapter (`src/next/inquiry/adapters.js`), and without `INQUIRY_DELIVERY` there is none.

| Tests | Who answers the request | Data | Can it leave? |
|---|---|---|---|
| **A form sent in the browser:** `agri-trade.desktop`, `cassava-korea`, `cassava-procurement`, `consolidation`, `contact`, `ecosystem`, `passion-fruit`, `passion-fruit.desktop`, `quick-rfq`, `quick-rfq.mobile`, `trade-desk` | The test, with a `page.route` set before the form is sent | `Example Co`, `Example Foods B.V.`, `example.com` (a domain reserved for examples, nobody's mailbox) | No: it never leaves the browser |
| **A refused request to a real endpoint:** `consolidation`, `contact`, `ecosystem`, `passion-fruit`, `route-lookups`, `trade-desk` (400, 415); `next`, `next-cms/cms` (401 of `/api/revalidate`) | The server | Wrong on purpose | No: it is refused before the adapter |
| **A valid request to each of the four real endpoints:** `inquiry-endpoints.local-build`, the only one | The server: 503, no adapter | `HMV TEST`, `TEST - ignore`, `test@example.com` | No: its server has no delivery, and a `*.local-build` file never runs against a hosted preview |
| **A parcel registered, from the first question to its code:** `parcels.local-build`, the only one | The server of this machine, which keeps it in its memory (`src/next/parcels/store.js`) | `Nguoi Thu Mot`, numbers and addresses of nobody | No: that endpoint has no delivery at all, and the file never runs against a hosted preview |
| **Accepted inquiries, retries, duplicates and the four adapters:** `tests/unit/` | Doubles in the same process | Made up | No: `fetch` without a double fails |
| **The CMS suites:** `next-cms/` | A mock CMS on this machine | No inquiry | No |
| **All the others**, `next-visual/` included | | Nothing is sent; `trade-solutions` and `commercial-intelligence` check that | No |

What keeps it so:

- The suites start their own server, never one that is already running, with `INQUIRY_DELIVERY` empty whatever the shell or an `.env` file says (`playwright.next.config.js`, `next-cms/env.js`).
- Every spec takes `test` and `expect` from `tests/support/e2e.js`. A page's request to `/api/` that the server has answered fails the test, except `GET /api/gift-lanes`, which takes nothing in and says what the gift lanes show anyway, and `POST /api/parcel-quote`, which works out a price, knows nobody and keeps nothing. A `*.local-build` spec that registers a parcel names the endpoint itself (`test.use({ simulated: [...] })`). Against a hosted preview, which may have a delivery, the request is stopped as well.
- `tests/support/dom.js` takes the network away from the unit tests.
- `tests/scripts/no-delivery.test.js` fails when one of these goes missing.

Outside the tests: `scripts/smoke.mjs` sends GET requests only, and `scripts/check-inquiry-sheet.mjs`, which can write a test row, is run by hand by the owner; no test, npm script or workflow calls it.

### Unit-test doubles (`tests/support/`, `vitest.config.js`)

The three ports shared views import resolve to their Next.js implementations; two stand-ins are explicit: `tests/support/image.jsx` is `next/image` with the optimizer switched off (the app's `/_next/image` endpoint does not exist in a unit test; the optimizer is checked in the browser by `tests/next/images.desktop.spec.js`), and a small plugin gives static image imports the `{ src, width, height }` shape the bundler gives. `tests/support/TestRouter.jsx` provides the App Router contexts so a view calling `usePathname` or `useSearchParams` renders at a given URL, and `tests/support/cmsTransport.js` is the transport of the CMS mapper tests (the production one is server-only and exercised by `tests/next-cms/`).

### Visual baselines of the Next.js build (D-14)

`tests/next-visual/` compares the Next.js build with committed baselines (`*-linux.png`): every page, one product and one article, full page in EN and VI with images masked (a hero photograph behind text is hidden instead, so the text is compared), and the first viewport in EN with images; plus the Simplified Chinese and Korean cassava pages and the Korean market page (first viewport and full page; their CJK and Hangul text renders in the image's system fonts) the cassava supply-evidence preview, open; and the language menu of the page-scoped header, open on the Korean page. The homepage is taken without the season's campaign; the campaign has pictures of its own on a fixed clock with the lanes' answer written in the test (no schedule, the U.S. confirmed, late), and after Tết or stopped the homepage must equal its ordinary baseline; the nine destinations of the gift page have one too. Reduced motion, images decoded and every font face loaded before each screenshot; zero tolerance; no retries. The Google Fonts CSS and files are served from `tests/next-visual/fonts/` (Google serves different builds by user agent, region and day); to refresh them, capture them again in the pinned image and regenerate the baselines. Linux only: CI runs it in the pinned image `mcr.microsoft.com/playwright:v1.64.1-noble` (job `visual`), which also rendered the baselines; on failure the diffs are in the `visual-diff` artifact.

An accepted visual change regenerates only the changed baselines (`--update-snapshots=changed`) in the same commit, with the measured diff in the commit message; the original D-14 set stays in commit `73e8c26`, for the cumulative comparison at cutover (G-8). A diff beyond G-8 needs the design owner's sign-off first.

To regenerate the baselines, from a commit that contains the change:

```bash
docker run --rm --ipc=host -e CI=true -v "$PWD:/repo:ro" -v "$PWD/tests/next-visual:/out" \
  mcr.microsoft.com/playwright:v1.64.1-noble bash -c \
  "git config --global --add safe.directory '*' && git clone -q /repo /work && cd /work && npm ci && npx next build &&
   npx playwright test -c playwright.next-visual.config.js --update-snapshots=changed;
   cp -r tests/next-visual/visual.spec.js-snapshots /out/"
```

To view the HTML report after a test run:

```bash
npx playwright show-report
```

## Coverage of the retired suites

The Vite frontend's Playwright suites (`tests/*.spec.js`) were removed with it. Each assertion is covered by the Next.js suites, or was ported to `tests/next/site.spec.js`:

| Retired assertion | Now |
|---|---|
| routes load with their own h1; unknown route is a not-found page | `tests/next/next.spec.js` (server HTML and h1 per URL, 404 per URL form), `route-lookups.spec.js` |
| legacy `/en/*`, `/vi/*`, `/vi/blog/*`, `?lang=` | `next.spec.js` redirect chains (one 308 hop), `language-switch.desktop.spec.js` |
| language switching and persistence | `language-switch.desktop.spec.js` (the language is in the URL now: no stored preference) |
| `#initiate-trade` deep link, Quick RFQ, "never claims a request was received" | `agri-trade*.spec.js` (the form's page since the four-brand redesign), `quick-rfq*.spec.js` |
| the nav "HMV Trade Desk" button opens the desk; no support chat; the Trade Desk with the product (passion fruit, cassava) | `trade-desk.spec.js`, `passion-fruit.spec.js`, `cassava-procurement.spec.js` |
| EcoNews: list, detail, rich content, states, localized slugs, takedown, no admin cookie, no secret in bundles; About from the CMS | `tests/next-cms/` (server-rendered; the browser never calls the CMS) and the unit tests of the mappers and `RichText` |
| contact form fields and "draft prepared, never sent"; footer; back/forward; `/supply-chain#commodities`; no runtime error and every image loaded on the key pages | **ported:** `tests/next/site.spec.js` |
| `/sitemap.xml`, `/robots.txt` | `next.spec.js` (sitemap, robots), `sitemap.local-build.spec.js` |
| Next.js URLs render on the Vite build (rollback compatibility) | obsolete: rollback is a previous Next.js deployment or a revert, see `docs/architecture.md` |
| unknown blog slug redirects to `/insights` | changed on purpose: an unknown article is a real 404 (`next.spec.js`, accepted exception D-17) |
| unit: `AboutPage`, `usePage`, `useFetched`, the Vite navigation adapter, the soft 404 of `ProductDetailPage` | removed with that code; the shared views are tested directly (`ProductView.test.js`, `AboutView` through `tests/next-cms/`), 404s by `route-lookups.spec.js` |

## Updating tests after intentional changes

- **New route:** add it to `URLS` in `tests/next/next.spec.js` (and the visual set in `tests/next-visual/visual.spec.js` if it should have baselines).
- **Changed UI copy or selectors:** update the relevant spec. Do not disable assertions to make tests pass.
- **Accepted visual change:** regenerate only the changed baselines (below), in the same commit.
- **Private media:** `tests/next/private-media*.spec.js` fail if an original, a design reference, a document or an unfinished download becomes reachable or lands in the build output.

## CI notes

- Set `CI=true` for single-worker mode and retries. The webServer starts its own `next start` on port 4175; ensure it is free (a server that is already there is never used).
- "The runner has received a shutdown signal" during `npm test` is a unit test out of memory: a failed `assert.equal` of two DOM nodes prints both trees. Compare nodes with `assert.ok(a === b)`, and look for the test file missing from the log.
- `.github/workflows/ci.yml`: lint, unit tests, build, type-check, the E2E suite, an indexable production smoke, the CMS suites, and (job `visual`) the baselines in the pinned image.
