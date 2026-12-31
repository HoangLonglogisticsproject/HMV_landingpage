# SEO keyword map

Which page answers which search, so that the pages of HMV Global and its four brands do not compete with each other. The titles and descriptions are in `src/views/meta.js` (golden passion fruit: `src/data/passion-fruit/`, dried cassava chips: `src/data/productPages.js`, consolidation: `src/data/logistics/vnCambodiaConsolidation.js`, About: `src/data/company/about.js`).

`tests/unit/views/keyword-map.test.js` reads the tables below, so this file and the site cannot drift apart. It fails when a page has no row, when two pages share a keyword, when a word of a page's keyword is missing from its title, when a reserved word is in another page's title, or when a title or description is repeated or too long.

## Rules

- **One page, one intent.** The keyword is the phrase the page leads with. Related phrases go in the headings and the text, not in a second page.
- **Three levels.** The parent brand answers who HMV Global is. A brand page answers for a service. A catalogue page answers for a product or a product group. The home page never leads with a product or a single service.
- **Vietnamese is written for Vietnamese searches**, not translated from the English keyword.
- **Articles answer a question** ("FOB vs CIF", "cargo arrived at port but not released"), never "supplier" or a service name, and link to the page that sells. They are not in the table.
- **No figures.** No search volume or difficulty is recorded here, because none was measured. Add them only from Search Console or a keyword tool, with the date and the source.

## The map

### HMV Global: the parent brand and what the brands share

| Page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/` | international B2B trade ecosystem | hệ sinh thái thương mại B2B quốc tế | To know who HMV Global is and which brand fits |
| `/ecosystem` | HMV Global B2B brands | hệ sinh thái HMV Global | To see how the four brands relate |
| `/supply-chain` | supply chain coordination Vietnam | điều phối logistics chuỗi cung ứng | To see what is coordinated between order and delivery, and to get a freight quote for one lane |
| `/packaging-logistics` | export packaging container loading | đóng gói xuất khẩu đóng container | To check how cargo is packed and loaded |
| `/corridors` | US Vietnam Cambodia trade corridors | hành lang thương mại Hoa Kỳ Việt Nam Campuchia | To see which markets are connected |
| `/corridors/us-vietnam` | US Vietnam trade corridor | hành lang thương mại Hoa Kỳ Việt Nam | To see what is planned between the two markets |
| `/corridors/vietnam-cambodia-global` | Vietnam Cambodia global trade corridor | hành lang thương mại Việt Nam Campuchia toàn cầu | To see what is exported from both countries |
| `/corridors/vietnam-cambodia` | Vietnam Cambodia trade corridor | hành lang thương mại Việt Nam Campuchia | To understand the route before choosing a service |
| `/about` | HMV Global founding team | giới thiệu HMV Global | To check the company behind the offer |
| `/about/strategic-projects` | wind solar energy projects | dự án điện gió điện mặt trời | To see the exploratory projects |
| `/activities` | HMV Global activities | hoạt động HMV Global | To see the people behind HMV |
| `/insights` | Vietnam trade logistics guides | kiến thức xuất nhập khẩu logistics | To learn before buying or shipping |
| `/regulations` | Vietnam plant quarantine food safety regulations | quy định kiểm dịch thực vật an toàn thực phẩm | To find an official text |
| `/contact` | contact HMV Global | liên hệ HMV Global | To send a request to the right brand |
| `/privacy` | HMV Global privacy notice | quyền riêng tư HMV Global | To see how personal details are used |

### HMV Global AgriTrade: agricultural products and raw materials

| Page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/ecosystem/agri-trade` | Vietnam agricultural products supplier | nhà cung ứng nông sản Việt Nam | A B2B partner for several products |
| `/ecosystem/agri-trade/products` | Vietnamese fruit spices cassava catalogue | danh mục sản phẩm trái cây gia vị sắn | To browse what HMV supplies |
| `/products/fresh-fruit` | Vietnam fresh fruit supplier | trái cây tươi Việt Nam nhập khẩu | To compare fruit for import |
| `/products/spices-cashew-nuts` | Vietnam spice cashew supplier | gia vị hạt điều Việt Nam | Dry ingredients for a food factory |
| `/products/cassava-starch` | cassava chips tapioca starch industrial | sắn lát khô tinh bột sắn công nghiệp | To choose between chips and starch |
| `/products/passion-fruit` | golden passion fruit supplier Vietnam | nhà cung ứng chanh dây vàng Việt Nam | To import golden passion fruit |
| `/products/passion-fruit/foodservice` | passion fruit hotels foodservice | chanh dây vàng khách sạn F&B | Fruit for a kitchen or a bar |
| `/products/passion-fruit/retail` | passion fruit supplier retailers | chanh dây vàng đối tác bán lẻ | Fruit for a shelf |
| `/products/dried-cassava-chips` | dried cassava chips supplier Vietnam | nhà cung cấp sắn lát khô Việt Nam | Bulk chips for feed, starch or bioethanol |
| `/products/bananas` | Cavendish banana supplier Vietnam | nhà cung cấp chuối Cavendish Việt Nam | To import green Cavendish |
| `/products/dragon-fruit` | dragon fruit supplier Vietnam | nhà cung cấp thanh long Việt Nam | To import dragon fruit |
| `/products/spices` | Vietnam pepper cinnamon star anise supplier | nhà cung cấp gia vị tiêu quế hồi | A named spice in bulk |
| `/products/nuts` | Vietnam cashew nut supplier | nhà cung cấp hạt điều Việt Nam | Cashew kernels by grade |
| `/products/tapioca-starch` | tapioca starch supplier Vietnam | nhà cung cấp tinh bột sắn Việt Nam | Starch for food or industrial use |

### HMV Global Logistics: international freight, customs, transit and consolidation

| Page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/logistics` | international freight customs U.S. | vận tải quốc tế tuyến Mỹ hải quan | A freight quote for a shipment, or someone to coordinate papers, customs and transport |
| `/logistics/vietnam-cambodia-consolidation` | Vietnam Cambodia LTL consolidation | ghép hàng Việt Nam Campuchia | To send less than a truckload |

### HMV Global Sourcing: global sourcing and B2B trade

| Page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/trade-solutions` | global sourcing company Vietnam | tìm nguồn hàng nhà cung cấp quốc tế | A partner to find and deal with suppliers, in any product group |

### HMV Global Commerce Network: B2B cargo and fulfillment partnerships

| Page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/ecosystem/commerce-network` | B2B cargo fulfillment network | mạng lưới cargo fulfillment B2B | A partner behind a fulfillment or e-commerce service company |

The page addresses companies that serve sellers. It never targets "fulfillment for my shop", "dropshipping supplier" or any other search by an individual seller.

## Prepared: gift parcels

Built, not published: the page is not in `PAGES` (`src/i18n/routes.js`), so the public site answers 404. When HMV publishes it, the row moves to the table of HMV Global above in the same change.

| Prepared page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/send-gifts-from-vietnam` | send gifts from Vietnam | gửi quà từ Việt Nam đi Mỹ Canada | An individual who wants to know if a gift can go, and how to prepare it |

One page for every country offered (`listed` in `src/data/logistics/giftSeason.js`: the U.S. and Canada) and for Tết: a country or a season is a section, never a second URL. The homepage's strip in season and the lines on `/supply-chain` and `/contact` lead here and take no search of their own: the homepage's title, description and share picture stay the parent brand's all year. It is a consumer search; `/logistics` (businesses, Vietnam–Cambodia) and `/supply-chain` (businesses) are not.

## Reserved words

A word below appears only in the titles of its owner's pages and, for a brand, of what is under them. Contact is exempt: its title names every need on purpose.

| Owner | Words (EN) | Words (VI) | Pages |
|---|---|---|---|
| HMV Global | ecosystem | hệ sinh thái | `/` `/ecosystem` |
| HMV Global AgriTrade | supplier, agricultural | nông sản | `/ecosystem/agri-trade` `/products` |
| HMV Global Logistics | customs, freight, LTL | hải quan, vận tải, ghép hàng | `/logistics` |
| HMV Global Sourcing | sourcing | tìm nguồn | `/trade-solutions` |
| HMV Global Commerce Network | fulfillment, cargo | fulfillment, cargo | `/ecosystem/commerce-network` |

## Where two pages are close

| Pages | How they differ |
|---|---|
| `/ecosystem/agri-trade` and `/ecosystem/agri-trade/products` | The brand and how it organises supply, against the list of products to browse |
| A product group and its products | Buying several products or choosing between them, against one named product |
| `/logistics`, the consolidation page and `/corridors/vietnam-cambodia` | The whole service, against one service (less than a truckload), against the route itself |
| `/logistics` and `/supply-chain` | The freight and customs service itself, with its quotes, against how the coordination works between the brands; the same chooser of a lane on both |
| `/trade-solutions` and `/ecosystem/agri-trade` | Finding suppliers in any product group, against the agricultural products HMV supplies |
| `/products/passion-fruit` and its two segment pages | Importers and wholesalers, against kitchens, against shops |

## What the search results showed (2026-12)

Read from ordinary result pages, to see who answers a search and what the searcher expects. They are observations, not measurements.

| Search | What ranks | What it means for HMV |
|---|---|---|
| Vietnam–Cambodia transport and customs, in English and Vietnamese | Forwarders and depots with service pages ([Proship](https://proship.vn/en/news/trucking-keo-container-di-campuchia), [ALS](https://als.com.vn/en/cross-border-transportation-vietnam-campuchia), [Tan Cang Moc Bai](https://saigonnewport.com.vn/en/port-company/tan-cang-moc-bai-dry-port)); parcel guides for individuals in Vietnamese ([GHN](https://ghn.vn/blogs/thong-tin-giao-hang/kinh-nghiem-gui-hang-di-campuchia-va-nhung-luu-y-can-biet)) | The page must be a service page, name the gate and the documents, and say it is for businesses |
| Sourcing company, supplier sourcing in Vietnam | Agencies and directories ([Sortlist](https://www.sortlist.com/agency/vietnam-b2b), [Global Sources](https://www.globalsources.com/knowledge/sourcing-from-vietnam-finding-the-right-supplier/), [Yellow Pages Vietnam](https://www.yellowpages.com.vn/products/395754199/vietnam-supplier-sourcing.html)) | Say what is done for the buyer, across product groups, not "agricultural" |
| Vietnamese agricultural suppliers | Directories ([Tridge](https://dir.tridge.com/suppliers/category-country/agriculture-food-vietnam)); little that is specific to dried cassava chips | Product pages with specifications are the opening |
| Fulfillment in Vietnam | Providers that sell to sellers ([ShipBob](https://www.shipbob.com/shipbob-locations/asia/vietnam/), [SEKO](https://www.sekologistics.com/en/regions/asia/vietnam/seko-logistics-vietnam-llc-hcmc)) | The page must say in its first line that it is for service companies |
| International B2B trade ecosystem | No clear commercial result | The home page builds the brand; the brand and product pages earn the traffic |

After release, compare this table with Search Console (queries by page) and move a keyword only when two pages show up for the same search.

## Prepared: imports of HMV Global AgriTrade

Built, not published: the page is not in `PAGES` (`src/i18n/routes.js`), so the public site answers 404 and no menu links to it. When HMV publishes it, the row moves to the table of HMV Global AgriTrade above in the same change.

| Prepared page | Keyword (EN) | Keyword (VI) | What the visitor wants |
|---|---|---|---|
| `/ecosystem/agri-trade/imports/us` | US corn soybeans for Vietnam | ngô đậu nành nhập khẩu từ Mỹ | A plant in Vietnam that needs U.S. raw material, or a U.S. supplier looking for a buyer |

One page per market of origin: a product or an application is a section, never a second URL. `/corridors/us-vietnam` stays the page about the trade corridor; `/trade-solutions` stays the page for products HMV has no category for.
