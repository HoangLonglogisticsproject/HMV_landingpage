# CMS integration

Status on 2026-10-20: EcoNews (Home "Latest Insights", `/insights`, `/blog/:slug`) and the About page (`/about`) can read the HMV CMS public API in **CMS mode**. The default build, production included, still renders the bundled copy in `src/data/articles/articles.js` and `src/data/company/about.js`. Enabling CMS mode in production is blocked on the items under [Before enabling in production](#before-enabling-in-production).

Verified end to end on 2026-10-20 against a local CMS (`main` 488e05d, real PostgreSQL): `[TEST]` articles were created, approved, published and archived through the CMS admin UI, then checked on the public API and on this site in CMS mode (listing, detail, rich text, cover and inline media, EN↔VI slugs, unpublished translation, draft, archived, empty and error states). `tests/fixtures/articles/cms-article.json` is the real published payload from that run.

Everything else (other pages, products, supply-chain stories, RFQ) is still static; see [Domain status](#domain-status).

## CMS public API used

All paths are under `{API_ORIGIN}/api/v1`. Only `@Public()` routes under `/public/*` are for the website. Every other route requires an admin session cookie plus a CSRF token, and the website must never call it.

| Endpoint | Returns |
|---|---|
| `GET /public/articles?locale=&page=&pageSize=&category=` | Published articles, newest first, as `{ items, page, pageSize, total }`. `pageSize` is at most 100. |
| `GET /public/articles/:slug?locale=` | One article: the summary fields plus `content` (Tiptap JSON with resolved image `src`/`alt`), `seo { title, description }` and `alternates[]` (`{ locale, slug }`, other **live** locales only). |
| `GET /public/article-categories?locale=` | `[{ code, name }]` (not used by the site; categories arrive inside each article). |

Rules, verified against the running CMS (`main` 488e05d):

- `locale` comes only from the query string and defaults to `vi`. An unknown locale returns `400 UNKNOWN_LOCALE`. Unknown query parameters (for example `limit`) return `400 VALIDATION_FAILED`, so the client sends only `locale` and `pageSize`.
- Only published, non-archived articles are served, and only in locales that are live (approved and published). Drafts, archived articles and unapproved translations return 404 and are missing from the list. There is no content fallback between locales.
- Slugs differ per locale and are unique per `(locale, slug)`. A slug only resolves with its own locale.
- Media URLs are absolute: `${MEDIA_PUBLIC_BASE_URL}/media/YYYY/MM/<uuid>.<ext>` (dev: `http://localhost:4000/media-files/...`).
- Responses, **including 400/404 errors**, are cached with `public, max-age=60, stale-while-revalidate=300`. Errors have the shape `{ statusCode, code, message, details? }`.
- The CMS sends no `Access-Control-Allow-Origin` for the site's origin. Its CORS list is shared with admin writes (`credentials: true`), so the site's origin must **not** be added to it. The site reaches the API same-origin instead (below).

Contract sources: `CMS_HMV/docs/api/public-content-contract.md`, `CMS_HMV/docs/api/openapi-spec.json`.

## How it works here

The site is one Next.js app. It reads the CMS **on the server** when `CMS_CONTENT=true`: the browser never calls the CMS (no CORS, no same-origin proxy, no CMS origin in any client bundle). The legacy Vite client (browser transport, data hooks, `?lang=` handling and its dev-server proxy) was retired with the Vite frontend.

| Piece | File |
|---|---|
| Mode flag | `CMS_CONTENT=true` in the server environment, read at build and at regeneration (`src/next/content.ts`). Off: the bundled content, and no CMS request is made. |
| Origin | `CMS_API_ORIGIN`, server only. |
| CMS contract | `src/lib/cms.js`: the URL builder (`/api/v1/public/...`) and error helpers. A transport is `get(path, params)` that rejects with `{ status }`. |
| Server transport | `src/next/cms.ts`: 300 s data cache under the tag `cms` (`CMS_REVALIDATE_SECONDS` overrides it in tests), `Cache-Control: no-cache` on requests (asks caches in front of the CMS to revalidate; purges nothing), 8 s timeout, normalized errors. |
| Source selection, takedown list | `src/next/content.ts`: bundled or CMS, `CMS_BLOCKED_SLUGS`. |
| API clients (mappers) | `src/features/articles/api.js`, `src/features/pages/api.js`: take the transport as their first argument and map CMS DTOs to the view shape the pages render. No `fetch`, caching or environment access (unit tests use `tests/support/cmsTransport.js`). |
| Cards and states | `src/features/articles/ArticleGrid.jsx` (Home shows 3, `/insights` shows up to 100: no pagination UI yet). |
| Rich text | `src/features/articles/RichText.js` (see [Rich text](#rich-text)). |
| Operator endpoint | `POST /api/revalidate` with `x-revalidate-secret: <REVALIDATE_SECRET>`. |
| Tests | `tests/next-cms/` against a mock CMS server (`npm run test:e2e:cms`), including the stale-on-error suite. |

With CMS mode on, the CMS is the only source: a failed request never falls back to bundled articles (an uncached page whose CMS request fails is a 5xx; a cached one stays in place until the CMS answers again).

### Running locally

```bash
# CMS_HMV: Postgres (docker compose up -d postgres), then pnpm dev:backend (:4000) and pnpm dev:frontend (:3000)
CMS_CONTENT=true CMS_API_ORIGIN=http://localhost:4000 npm run dev   # the site on :4175, EcoNews from the local CMS
npm run test:e2e:cms                                                # against the mock CMS instead: no CMS needed
```

## Locale and slug resolution

Each article has one URL per language: `/blog/<en-slug>` and `/vi/tin-tuc/<vi-slug>`, each with its own canonical and a reciprocal `hreflang` set built from the CMS `alternates`. For a slug in language `L`, on the server:

1. Found in `L`: render it.
2. Not found in `L` but found in the other language: if its `alternates` contain `L`, answer **308** to this language's URL; without an `L` alternate, answer 200 with "not available in this language" (noindex) and a link to the published version.
3. Not found in either, or on `CMS_BLOCKED_SLUGS`: **404** under every URL form.

The language menu on an article links to its alternate. Static mode (CMS off) has one bundled article per slug pair.

### Legacy URLs

- `/en/blog/<slug>`, `/vi/blog/<slug>` and `/tin-tuc/<slug>` (the CMS admin's link format) take one 308 hop to the localized URL above.
- The bundled articles' URLs (`/blog/exporting-passion-fruit-eu`, `/blog/optimizing-tropical-logistics`, `/blog/circular-agriculture`, and their Vietnamese slugs) keep working in CMS mode **only if** those articles are recreated in the CMS with the same per-locale slugs:

| Article | `en` slug | `vi` slug |
|---|---|---|
| Passion fruit EU | `exporting-passion-fruit-eu` | `xuat-khau-chanh-day-eu` |
| Tropical logistics | `optimizing-tropical-logistics` | `toi-uu-hoa-logistics` |
| Circular agriculture | `circular-agriculture` | `nong-nghiep-khep-kin` |

## Pages (About)

`GET /api/v1/public/pages/about?locale=` returns the published copy of one locale as typed JSON (CMS_HMV
`AboutPageContent`: hero, purpose, vision, mission, values, team), plus `seo`. Locales are published
independently in the CMS (submit → approve → publish per locale).

| Piece | File |
|---|---|
| Client | `src/features/pages/api.js` (`fetchPage`: 200 → `ready`, 404 → `not-found`, anything else → error) |
| Bundled copy | `src/data/company/about.js`, EN + VI in the CMS shape (the CMS was seeded from it) |
| Rendering | `views/about/AboutView.jsx` + `CompanyStory.jsx` : same markup for both sources; the panel with the four HMV brands, icons, grids and the `/contact` link stay in code |

- The h1 and lead come from `hero`; `seo` sets the meta title/description (route metadata, `src/next/seo.ts`).
- CMS mode states: ready, an error (5xx for an uncached page; no noindex), and "not published in this language" (200, noindex, no canonical). The bundled copy
  is never shown in CMS mode, and the other language is never shown automatically.
- Lists are rendered as the CMS sends them. The layout expects about 3 highlights, 4 values and 4 team members;
  other counts wrap in the existing grids (team icons repeat `Award` after the fourth member).
- Site chrome keeps its own labels: the nav/footer "About HMV" label and the shared contact CTA stay in `data/hmv.js`.

## Rich text

`content` is rendered by a whitelist renderer, not as HTML:

- Each Tiptap node becomes a React element; text stays a string child, so React escapes it. There is no `innerHTML`/`dangerouslySetInnerHTML` and no new dependency.
- Supported, matching the CMS validator (`CMS_HMV/backend/src/modules/articles/rich-content.ts`): `paragraph`, `heading` (2, 3), `blockquote`, `bulletList`, `orderedList` (`start`), `listItem`, `codeBlock`, `horizontalRule`, `hardBreak`, `image`; marks `bold`, `italic`, `strike`, `underline`, `code`, `link`.
- Links use the CMS `isSafeHref` rule (http, https, mailto, tel, `#…`, `/…`; no control characters). Unsafe links keep their text without the link. `target` is only ever `_blank`, which always gets `rel="noopener noreferrer"`; other `rel` tokens are whitelisted.
- Images (`src` resolved by the CMS) render only from http(s) or `/` URLs, with `alt`, `loading="lazy"`; a missing `src` (deleted media) renders nothing.
- Unknown nodes keep their text and drop the wrapper; unknown marks and attributes (`class`, `style`, event handlers) are dropped. Heading levels other than 3 render as `h2`.
- The bundled articles are converted to the same JSON, so one renderer serves both modes.

Styles for elements the bundled articles never used (`h3`, `ol`, `blockquote`, `a`, `img`, `pre`, `hr`) are minimal placeholders in `hmv.css` pending design review.

## SEO

Server rendering: the content and the metadata are in the initial HTML; every language has its own URL with `hreflang`; the sitemap is generated and includes every CMS article (cached until revalidation, regenerated before it answers, 5xx while the CMS fails). Not-found and unavailable states set `noindex`; a temporary outage does not deindex a live article (the last good page stays: tests/next-cms/stale.spec.js). Design and takedown runbook: [architecture §7 and §9.3](architecture/NEXTJS_TARGET_ARCHITECTURE.md#7-data-fetching-and-the-cms-layer) (a historical design record).

## Before enabling in production

1. A deployed CMS API, with media on https (`MEDIA_PUBLIC_BASE_URL`).
2. `CMS_API_ORIGIN` and `REVALIDATE_SECRET` set in the Vercel environment (server only). No rewrite and no CORS entry: the site does not call the CMS from the browser, so do not add it to the CMS `CORS_ORIGIN`.
3. A CDN or rate limit in front of the public API (the CMS has none on public routes).
4. The CDN check described in `src/next/cms.ts` (whether it honours `Cache-Control: no-cache` revalidation), then `CMS_CONTENT=true`.
5. The three bundled articles recreated in the CMS with their legacy slugs (table above).
   The two dried cassava chips buyer guides (`data/articles/articles.js`) too, under the same EN and VI slugs: the cassava pages link them by those slugs (`data/productPages.js` `guides`), and a CMS article has no Trade Desk source, so their call to action would fall back to the quotation link until the CMS contract carries one.
6. Editors should not add "| HMV Global" to SEO titles; the site appends it.

## CMS-side follow-ups (no CMS change made)

- The public API exposes only the article-level `publishedAt`, so an English version that went live later shows the first publish date.
- The CMS admin builds public links as `/tin-tuc/<slug>`; the site uses `/blog/<slug>`.
- `public-content-contract.md:43` links to an admin-contract anchor that no longer exists.
- Error responses carry the public cache header (see above).

## Domain status

| Domain | CMS status | Landing page today |
|---|---|---|
| EcoNews articles | Implemented, public | `CMS_CONTENT=true`: public API, on the server. Default: `data/articles/articles.js`. |
| Media assets | Admin API only; public URLs arrive inside article payloads | Bundled `src/assets`, plus CMS media inside articles when `CMS_CONTENT=true` |
| Website pages | About: implemented, public (`/public/pages/about`). Other pages: not modelled | About: `CMS_CONTENT=true` via `features/pages`, default `data/company/about.js`. Others: `copy` in `data/hmv.js` |
| Supply chain stories | Absent: mock UI in the admin app only | `stages` in `data/hmv.js` |
| Commodities / products | Planned: scaffold schema, no endpoint | `products` in `data/hmv.js`, `data/productPhotos.js` |
| RFQ / contact | Absent: no endpoint, model, spam protection or public rate limit | mailto drafts (`features/inquiries`) |

Do not build against the scaffold schemas or mock fixtures. They are expected to change. If the CMS later adds a public RFQ POST, it needs server-side validation, rate limiting and spam protection, and the CMS Origin check also applies to public POSTs.
