# Image asset debt

| | |
|---|---|
| Status | 2026-11-09 (architecture §11), measured again on 2026-12-23 for the four-brand redesign; the homepage's hero replaced by its original on 2026-12-24. For the content owner: photographs to replace with larger originals. |
| Related | [Architecture §11](NEXTJS_TARGET_ARCHITECTURE.md#11-images-fonts-and-css) · `tests/next/images.desktop.spec.js` (`ORIGINAL_LIMITED`) · `scripts/image-fidelity.mjs` |

These 22 sources (and the passion fruit derivatives below) are the photographs HMV supplied, at their full resolution: the export kept every pixel. They are smaller than the size the site paints them at on a sharp screen, so they look softer there than the layout allows. The fix is a larger original of the same photograph; the code never enlarges an image.

**What HMV should send first**, the most visible on top:

| # | What | Where | The site has | Needed |
|---|---|---|---|---|
| 1 | The official logo | Header, footer, centre of Our Ecosystems | 360×240, the tagline cut at the lower edge | The master artwork with the whole tagline (below) |
| 2 | `factory-visit` | Hero of HMV Global Sourcing, two thirds of a wide screen | 960×1280, upright | The original photograph, 2560 px wide or more; one taken in landscape format would suit the place better |
| 3 | `fruitFarm` | Hero of HMV Global AgriTrade, the same place | 1280×960 | The original photograph, 2560 px wide or more |
| 4 | `gifts/tet-family` | The Tết campaign on the homepage and the gift page, two thirds of a wide screen | 1536×1024 | The same picture 2560 px wide or more, in time for the campaign; the site's file keeps every pixel of the one supplied |
| 5 | `logis3` | Hero of HMV Global Logistics, the same place | 1280×1280 | The original photograph, 2560 px wide or more |

Send the file as the camera or the phone stored it, not a copy passed on by a chat application. Most files here measure 960×1280 or 1280×960, a usual size of such copies, so the originals may still be on the phones that took them. With each photograph HMV confirms that it may be published: whose it is, and that nobody can be recognised who has not agreed. The hero of HMV Global Commerce Network (`pack1`, 2560×1920) is large enough.

**The nine destinations** (`public/media/destinations/`, 1024 px wide, on the gift page). All are photographs their authors released under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): commercial use and no credit asked. Each has a public page on Wikimedia Commons that says so; opened on 2027-01-01, with the SHA-1 of the eight original files downloaded that day equal to the one Commons states. Exported as WebP; `tower-bridge` and `brandenburg-gate` are cropped, nothing is drawn, added or recoloured. They show the country, not an office, a branch or a customer of HMV, and the page says so. CC0 covers the photograph alone: do not use one as a mark, or to suggest that a landmark's owner endorses HMV.

| File | Place | Author | Page on Commons (`https://commons.wikimedia.org/?curid=…`) |
|---|---|---|---|
| `golden-gate-bridge` | Golden Gate Bridge from Battery Spencer | Joseph Barrientos | 61902065 |
| `tower-bridge` | Tower Bridge | Alex Liivet | 63978720 |
| `sydney-harbour-bridge` | Sydney Harbour Bridge | Servite et contribuere | 177351017 |
| `peyto-lake` | Peyto Lake, Banff | Ethan Conley | 75790384 |
| `gyeongbokgung` | Geunjeongjeon, Gyeongbokgung | Brady Bellini | 145436043 |
| `mount-fuji` | Chureito Pagoda and Mount Fuji | Dang Son | 73659632 |
| `marina-bay` | Marina Bay | Dhruv Deshmukh | 61900880 |
| `brandenburg-gate` | Brandenburg Gate | Leonhard Lenz | 126516690 |
| `eiffel-tower` | Eiffel Tower and the Seine, by day | John Towner | 61900636 |

**The homepage's hero** (`hmv-macro-ocean`) led this list with 800 px. Its original, 2400×1729, was in the Git history (`git show 3648c7f:src/assets/hmv-macro-ocean.png`); commit `cfd4803` had reduced it when it was a small inset beside the text. The site now serves that original as a WebP of the same size: the same photograph, nothing enlarged. Only a screen 1920 px wide at DPR 2 asks for slightly more than it has.

**The official logo.** The site shows `src/assets/logohmv.webp` (360×240), never stretched, recoloured or redrawn, at 118 px in the header and footer (94 px on a phone) and up to 180 px at the centre of Our Ecosystems; only that last place, on a 3x phone, needs more pixels than the file has (467). The file was reduced from a 1536×1024 PNG with a transparent ground that is still in the Git history (`git show 3648c7f:src/assets/logohmv.png`): enough pixels for every place. Both files end in the middle of the tagline: the "g" of "Connecting the world" is cut at the lower edge. No whole version exists in the repository: of every image in every commit (searched on 2026-12-24), the other logos are earlier, different designs (`hmv-global-logo*.png`) or belong to a template (`public/img/logo.png`), and no vector file was ever committed. Still needed from HMV: the master artwork (SVG, AI or PDF; otherwise a transparent PNG at least 1500 px wide) with the whole tagline and clear space around it. Until then nobody completes the missing part by hand.

How the numbers were measured (Chromium, `next start`, every page and every lightbox, `object-fit` included: a cover crop paints the whole image wider than its box):

- **Max rendered, desktop:** the largest painted size in CSS px at 1280 × 800, 1440 × 900 and 1920 × 1080, with where it occurs.
- **Ideal at DPR 2:** max rendered desktop × 2, the pixels a 2× desktop or laptop screen needs.
- **Max rendered, phone / ideal at DPR 3:** the same at 390 × 844, × 3.
- **Status:** insufficient where the source is more than 5% narrower than the ideal (the tolerance of the test).

| Asset | Source (px) | Max rendered, desktop (CSS px) | Ideal at DPR 2 | Max rendered, phone (CSS px) | Ideal at DPR 3 | Status |
|---|---|---|---|---|---|---|
| `car` | 960×1280 | 535×713 (/activities lightbox, 1920 px wide) | 1069×1425 | 350×467 (/activities) | 1050×1400 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `cassava-bulk-stock` (products/) | 960×1280 | 1080×1440 (/blog/importing-dried-cassava-chips-from-vietnam, 1280 px wide) | 2160×2880 | 358×477 (/products/dried-cassava-chips) | 1074×1432 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `cassava-container-loading` (products/) | 1530×1148 | 1080×810 (/blog/dried-cassava-chips-ethanol-procurement-guide, 1280 px wide) | 2160×1621 | 358×269 (/products/dried-cassava-chips) | 1074×806 | Original source insufficient: desktop DPR 2 |
| `container1` | 960×1280 | 552×736 (/packaging-logistics, 1280 px wide) | 1104×1472 | 350×467 (/) | 1050×1400 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `dried-cassava-chips` (products/) | 960×1280 | 552×736 (/products/cassava-starch, 1440 px wide) | 1104×1472 | 350×467 (/ecosystem/agri-trade/products) | 1050×1400 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `dried-cassava-chips-detail` (products/) | 960×720 | 1080×810 (/blog/china-cassava-chip-imports-2026, 1920 px wide) | 2160×1620 | 358×268 (/products/dried-cassava-chips) | 1074×806 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `factory-visit` | 960×1280 | 1267×1690 (/trade-solutions, 1920 px wide) | 2534×3379 | 390×520 (/trade-solutions) | 1170×1560 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `farm-team` | 1308×1600 | 1080×1321 (/blog/circular-agriculture, 1920 px wide) | 2160×2642 | 358×438 (/ecosystem/agri-trade) | 1073×1313 | Original source insufficient: desktop DPR 2 |
| `forest-team` | 1218×912 | 910×682 (/activities lightbox, 1920 px wide) | 1821×1363 | 351×263 (/activities) | 1052×788 | Original source insufficient: desktop DPR 2 |
| `fruitFarm` | 1280×960 | 1267×950 (/ecosystem/agri-trade, 1920 px wide) | 2534×1901 | 390×292 (/ecosystem/agri-trade) | 1170×878 | Original source insufficient: desktop DPR 2 |
| `fruitWeighing` | 960×1280 | 457×609 (/ecosystem/agri-trade, 1440 px wide) | 913×1218 | 350×467 (/ecosystem/agri-trade) | 1050×1400 | Original source insufficient: phone DPR 3 |
| `grower-visit` | 960×1280 | 539×719 (/activities lightbox, 1920 px wide) | 1078×1438 | 350×467 (/activities) | 1050×1400 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `hmv-macro-ocean` | 2400×1729 | 1267×912 (/, 1920 px wide) | 2534×1825 | 390×281 (/) | 1170×842 | Original source 5.3% short at 1920 px and DPR 2, sufficient everywhere else |
| `logis2` (logistic/) | 1280×960 | 887×665 (/activities lightbox, 1920 px wide) | 1774×1330 | 351×263 (/activities) | 1052×789 | Original source insufficient: desktop DPR 2 |
| `logis3` (logistic/) | 1280×1280 | 1267×1267 (/logistics, 1920 px wide) | 2534×2534 | 390×390 (/logistics) | 1170×1170 | Original source insufficient: desktop DPR 2 |
| `logohmv` | 360×240 | 180×120 (/ecosystem, 1440 px wide) | 359×240 | 156×104 (/ecosystem) | 467×311 | Original source insufficient: phone DPR 3 |
| `material-discussion` | 900×1600 | 404×719 (/activities lightbox, 1920 px wide) | 809×1438 | 350×622 (/trade-solutions) | 1050×1867 | Original source insufficient: phone DPR 3 |
| `passion-fruit-cut` | 960×1280 | 552×736 (/products/fresh-fruit, 1920 px wide) | 1104×1472 | 350×467 (/products/fresh-fruit) | 1050×1400 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `tapioca-starch-reference` | 830×558 | 618×415 (/products/tapioca-starch, 1280 px wide) | 1235×830 | 391×263 (/ecosystem/agri-trade/products) | 1173×789 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `team-gathering` | 1600×1200 | 887×665 (/activities lightbox, 1920 px wide) | 1774×1330 | 351×263 (/activities) | 1052×789 | Original source insufficient: desktop DPR 2 |
| `visit` | 1230×922 | 887×665 (/activities lightbox, 1920 px wide) | 1774×1329 | 351×263 (/activities) | 1052×789 | Original source insufficient: desktop DPR 2 |
| `visitfactory` | 838×739 | 791×698 (/activities lightbox, 1920 px wide) | 1582×1395 | 350×309 (/activities) | 1050×926 | Original source insufficient: desktop DPR 2 and phone DPR 3 |
| `golden-fruit-scene` (passion-fruit/production/) | 1254×1254 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `golden-fruit-display` (passion-fruit/production/) | 1120×714 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `golden-fruit-on-tree` (passion-fruit/production/) | 1254×560 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `golden-fruit-pile` (passion-fruit/production/) | 640×374 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `golden-fruit-cluster` (passion-fruit/production/) | 640×634 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `golden-fruit-halved` (passion-fruit/production/) | 540×260 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `fruit-protective-nets` (passion-fruit/production/) | 600×600 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `carton-twelve-compartments` (passion-fruit/production/) | 1086×1448 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `neutral-packaging-cartons` (passion-fruit/production/) | 1448×1086 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `neutral-carton-fruit` (passion-fruit/production/) | 808×570 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `vine-green-fruit` (passion-fruit/production/) | 960×1280 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `manual-sorting` (passion-fruit/production/) | 720×390 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `orchard-trellis` (passion-fruit/production/) | 1280×960 | by layout: up to the frame's painted width (a cover crop paints a wide image wider than its frame) | see note | | | Original source insufficient where a frame is painted wider than the source at DPR 2 or 3 |
| `foodservice-hero` (passion-fruit/production/) | 1086×1448 | 620×517 (/products/passion-fruit/foodservice, 1280 px wide, cover crop: 620 px of the source painted) | 1240×1033 | 328×226 (phone, 390 px wide; 984 px at DPR 3) | 984×678 | Original source insufficient: desktop DPR 2 (1086 px supplied of 1240 needed) |

The thirteen `passion-fruit/production/` rows give the derivative's size (the source of the site's copy, never enlarged: the edited product images are 1086 to 1448 px wide, the photographs 960 to 1280 px) and are not measured with the run above; their painted sizes are what `tests/next/images.desktop.spec.js` checks, and they are on its `ORIGINAL_LIMITED` list. A larger original of the same photograph is the fix, not a code change.

When an asset is replaced: export it like the others (WebP, quality 80, never enlarged), review it with `node scripts/image-fidelity.mjs <commit with the new original>`, remove it from `ORIGINAL_LIMITED` in `tests/next/images.desktop.spec.js` (the test then requires the ideal size), and remove its row here.
