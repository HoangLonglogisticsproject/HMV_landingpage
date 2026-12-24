# Dried cassava chips: product identity and China market intelligence

Maintenance notes for the cassava pages (`/products/dried-cassava-chips`, `/vi/san-pham/san-lat-kho`, `/zh-cn/cassava-chips`, `/ko/tapioca-chips`) and the China market update. No confidential material belongs here.

## Product identity (HMV only)

Unpeeled, sun-dried cassava chips: roots sliced with the peel retained and dried naturally in sunlight, not mechanically dried, for industrial buyers. It is sliced root: not cassava peel waste, peeled chips, starch, flour, pellets or fresh cassava. Written once per locale in the hero lead, the first trust point and the first FAQ answer of `src/data/productPages.js` (EN, VI), `cassavaChina.js` and `cassavaKorea.js`, and in the HMV paragraph of each buyer guide. No thickness, drying time, shelf life, yield or cost claim follows from the method, and a sample analysis does not by itself show peel status or drying method.

## Market statistics (national, not HMV)

`src/data/cassava/cassavaChinaMarket.js` is the only place the figures are written: China's imports of dried cassava chips, **HS 07141020**, by quantity, January-September 2026 compared with January-September 2025 (Vietnam 43.39%, Thailand 40.39%, Cambodia 15.49%; total 2,130,506 t, -57.3%). The category does not distinguish peel status or drying method and is never mixed with cassava starch (HS 110814) or broader totals. Every consumer reads this module:

- the EN/VI article (`data/articles/articles.js`, id `cassava-market-2026`) and the Chinese update (`data/cassava/cassavaChinaGuides.js`, `china-import-market-2026`, kind `market`), whose `['market']` block renders the share table (`features/cassava/MarketShares`, placed in the body by `features/articles/ArticleBody`: a real table with decorative bars on a plain 0-100% scale, fitting every width down to 320 px);
- the compact module after the supply network of the EN, VI and Chinese pages (`marketModule()`; the Korean page keeps its own market block);
- `tests/unit/data/cassava/cassavaChinaMarket.test.js`, which checks the figures against an independent transcription of the printed table.

To move to a newer period, change the data (figures, `period`, `published`, sources) and the prose figures in the three editions together; the test fails where they disagree. Never mix periods.

## Original sources

| Evidence | Source | Boundary |
|---|---|---|
| Import statistics | Vietnam Ministry of Industry and Trade, agriculture, forestry and fisheries market bulletin, 11 November 2026, printed pp. 26-27 (table "Sắn lát (HS 07141020)", p. 27), Chinese Customs data | Dried cassava chips only |
| Border disruption | United Nations in Cambodia, Socio-economic Impact Assessment of the Cambodia-Thailand Border Conflict, April 2026, PDF p. 101 | Cassava (and similar tubers) trade diversion in 2025; does not isolate dried chips or prove the cause of 2026 changes |
| Thai raw-material supply | Thailand Development Research Institute, "Markets Exist, Factories Are Ready, but Cassava Roots Are in Short Supply", 18 August 2026 | Cross-border uncertainty, cassava mosaic disease, drought; Thai downstream processing remains significant |

Copy never presents the disruption as the sole cause, says Thailand stopped exporting, or reads the figures as a demand recovery.

## Routing, SEO, attribution

- EN `/blog/china-cassava-chip-imports-2026` and VI `/vi/tin-tuc/thi-truong-san-lat-trung-quoc-2026` are a reciprocal hreflang pair (the article system). The Chinese `/zh-cn/cassava-chips/china-import-market-2026` is original single-language content (`SCOPED_CONTENT_PAGES`): its own canonical and sitemap entry, no alternates.
- Trade Desk call-to-action sources (an allow-listed analytics category, `lib/analytics.js`: `^[a-z][a-z0-9_-]{0,39}$`): `cassava_market_2026_en|vi|zh` from the articles, `cassava_market_insights` from the module; product `dried-cassava-chips`. The inquiry payload, CRM contract and analytics fields are unchanged; no personal data.
- Product pages keep supplier intent; the articles target market-research intent.

## Quality evidence

The website is a commercial channel, not a document repository. The public quality reference is one analysed sample, shown by its results, laboratory and month (`data/cassava/cassavaDossier.js`, shared by the EN/VI page and the Chinese and Korean pages). No report, certificate, report image or identification number is published, and there is no public document viewer or download. The detailed test analysis is given by HMV Sales to interested buyers, so the quality section carries one action, "Request Product Quality Information" (Chinese and Korean equivalents), which opens the existing HMV Trade Desk with dried cassava chips and source `cassava_quality_request`: no new form or field, nothing sent automatically.

A newer analysis replaces the reference only after its product scope and publication permission are confirmed, and its results are never merged with those of another report. Sharing a report privately with a buyer is not permission to publish it. Provenance and the original documents stay in private records outside the repository.

## Article links and content modes

The cassava page links to an article only if the active content mode publishes it (`publishedArticleSlugs` in `src/next/content.ts`, applied by `ProductView`): in bundled mode that is every bundled article; in CMS mode (`CMS_CONTENT=true`) only what the CMS publishes. A guide card or the market module's analysis link without a destination is left out (and the guides section with it when none is left), so no link answers 404. The Chinese update is bundled content and is not affected by the content mode.

## Market table

`features/cassava/MarketShares` is a four-column table (origin, the two shares, the volume with its year-on-year change beneath) that fits every width from 1440 down to 320 px, edge to edge on a phone. There is no scroll container, so no keyboard stop to reach in any browser; verified in Chromium and WebKit.
