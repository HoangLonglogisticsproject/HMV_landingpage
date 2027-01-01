// HMV Global's brand architecture, small enough for the site header: the parent brand, its four business brands (names,
// positioning and status approved by the owner, 2026-12-31), the capability they share, and the three trade corridors. This is the
// one source of the brands' names: a component takes them from here, and a test reads every sentence of the site for another one
// (tests/unit/data/ecosystem/names.test.js). There is no fifth brand: Logistics & Supply Chain Coordination supports all four. Each brand has one landing page, on
// the URL that already served its intent where one was indexed (/logistics, /trade-solutions), so no concept has two
// pages. Strategic projects (wind energy) belong to no brand and to no menu. The pages' copy is in brand*.js (one file
// per brand) and ecosystem.js.
//
// `status: 'proposed'`: in development, shown as such wherever the brand appears. `pillar`: the internal pillar a brand
// answers for (P01 Agriculture & Agro Trade, P02 Global Sourcing & International Trade, P03 Supply Chain & Logistics,
// P04 Commerce Logistics). They organise CRM, permissions, reporting and lead routing and are never rendered.
import { resolve } from '@/data/localized.js';
import { CATALOGUE_PATH, PAGES, PARCELS_PATH } from '../../i18n/routes.js';

const t = (en, vi) => lang => ({ en, vi })[lang];

/** The parent's name, which begins each brand's in every language. */
export const PARENT = 'HMV Global';
/** Gift parcels are HMV Global Logistics's: named with its other work once their page is open. */
const GIFTS = PAGES.includes('/send-gifts-from-vietnam');

const BRANDS = [
  {
    id: 'agri-trade',
    path: '/ecosystem/agri-trade',
    pillar: 'P01',
    corridors: ['us-vietnam', 'vietnam-cambodia-global'],
    name: 'HMV Global AgriTrade',
    positioning: t('Agricultural Products & Raw Materials', 'Nông sản & nguyên liệu nông nghiệp'),
    summary: t(
      'Fruit, spices, cashew and cassava from Vietnam, sourced to your specification.',
      'Trái cây, gia vị, hạt điều và sắn Việt Nam, tổ chức nguồn hàng theo quy cách của bạn.',
    ),
    // Its pages in the header's menu (components/layout/Navigation.jsx). The groups are named as in data/productCategories.js, which is
    // too large for the header; a test compares them.
    menu: [
      { path: '/ecosystem/agri-trade', name: t('About AgriTrade', 'Giới thiệu AgriTrade') },
      {
        title: t('Export from Vietnam', 'Xuất khẩu từ Việt Nam'),
        pages: [
          { path: CATALOGUE_PATH, name: t('Product catalogue', 'Danh mục sản phẩm') },
          { path: '/products/fresh-fruit', name: t('Fresh fruit', 'Trái cây tươi') },
          { path: '/products/spices-cashew-nuts', name: t('Spices & cashew nuts', 'Gia vị & hạt điều') },
          { path: '/products/cassava-starch', name: t('Cassava & starch', 'Sắn & tinh bột sắn') },
        ],
      },
    ],
  },
  {
    id: 'border-trade',
    path: '/logistics',
    pillar: 'P03',
    corridors: ['vietnam-cambodia'],
    name: 'HMV Global Logistics',
    positioning: GIFTS
      ? t('International Freight, Customs, Transit, Consolidation & Gifts Abroad', 'Vận tải quốc tế, hải quan, quá cảnh, gom hàng & gửi quà quốc tế')
      : t('International Freight, Customs, Transit & Consolidation', 'Vận tải quốc tế, hải quan, quá cảnh & gom hàng'),
    summary: t(
      'Ocean and air freight quotes with a focus on the U.S., plus customs, transit and LTL consolidation between Vietnam and Cambodia.',
      'Báo giá đường biển, hàng không chuyên tuyến Mỹ, cùng hải quan, quá cảnh và gom hàng lẻ Việt Nam – Campuchia.',
    ),
  },
  {
    id: 'sourcing',
    path: '/trade-solutions',
    pillar: 'P02',
    corridors: ['us-vietnam', 'vietnam-cambodia-global', 'vietnam-cambodia'],
    name: 'HMV Global Sourcing',
    positioning: t('Sourcing & B2B Trade beyond the Catalogue', 'Tìm nguồn cung & thương mại B2B ngoài danh mục'),
    summary: t(
      'Supplier search, negotiation and contract coordination across B2B product groups.',
      'Tìm nhà cung cấp, đàm phán và điều phối hợp đồng cho nhiều nhóm hàng B2B.',
    ),
  },
  {
    id: 'commerce-network',
    path: '/ecosystem/commerce-network',
    pillar: 'P04',
    corridors: [],
    // The network is being built with its first partners: no fulfillment or cargo service is in commercial operation yet.
    status: 'proposed',
    name: 'HMV Global Commerce Network',
    positioning: t('B2B Cargo & Fulfillment Network for Partner Companies', 'Mạng lưới cargo & fulfillment B2B dành cho doanh nghiệp đối tác'),
    summary: t(
      'Cargo and fulfillment partnerships for companies that serve online sellers.',
      'Hợp tác cargo và fulfillment cho doanh nghiệp phục vụ người bán hàng trực tuyến.',
    ),
  },
];

/** What the four brands share: a capability, never a brand of its own. */
const SUPPLY_CHAIN = {
  id: 'supply-chain',
  path: '/supply-chain',
  name: t('Logistics & Supply Chain Coordination', 'Điều phối logistics & chuỗi cung ứng'),
};

const CORRIDORS = [
  { id: 'us-vietnam', code: 'C1', name: t('U.S. – Vietnam', 'Hoa Kỳ – Việt Nam'), route: t('U.S. → Vietnam', 'Hoa Kỳ → Việt Nam') },
  {
    id: 'vietnam-cambodia-global',
    code: 'C2',
    name: t('Vietnam & Cambodia – Global', 'Việt Nam & Campuchia – Toàn cầu'),
    route: t('Vietnam & Cambodia → Global', 'Việt Nam & Campuchia → Toàn cầu'),
  },
  { id: 'vietnam-cambodia', code: 'C3', name: t('Vietnam – Cambodia', 'Việt Nam – Campuchia'), route: t('Vietnam ↔ Cambodia', 'Việt Nam ↔ Campuchia') },
];

const PATHS = Object.fromEntries([...BRANDS, SUPPLY_CHAIN].map(entry => [entry.id, entry.path]));

/** The brands whose landing page is under /ecosystem (the others keep the URL they were indexed under). */
export const ECOSYSTEM_BRAND_IDS = BRANDS.filter(brand => brand.path.startsWith('/ecosystem/')).map(brand => brand.id);
export const CORRIDOR_IDS = CORRIDORS.map(corridor => corridor.id);

/** What HMV Global AgriTrade's list in the header adds for its imports, by market, while its page is published. */
const IMPORTS = { us: { path: '/ecosystem/agri-trade/imports/us', name: t('U.S. corn & soybeans', 'Ngô & đậu nành Mỹ') } };
/** `markets`: those whose import page may be shown (src/next/openImports.ts); none, no group. */
export const importMenu = (lang, markets) => (markets.length ? [resolve({ title: t('Import into Vietnam', 'Nhập khẩu về Việt Nam'), pages: markets.map(id => IMPORTS[id]) }, lang)] : []);

/** HMV Global Logistics' list in the header, once the page of personal parcels may be shown (src/next/openImports.ts openMenu); until then the brand is a link. */
const PARCELS = [
  { path: '/logistics', name: t('About Logistics', 'Giới thiệu Logistics') },
  { title: t('Personal parcels', 'Kiện hàng cá nhân'), pages: [{ path: `${PARCELS_PATH}?from=menu`, name: t('International parcels', 'Gửi hàng quốc tế') }] },
];
export const parcelMenu = lang => resolve(PARCELS, lang);

/** A brand's full name, the same in every language. */
export const brandName = id => BRANDS.find(brand => brand.id === id).name;

/** The English key path of a brand's landing page, or of the shared capability (`supply-chain`). */
export const brandPath = id => PATHS[id];
export const corridorPath = id => `/corridors/${id}`;

/** The architecture in `lang`: the four brands, the shared capability, the corridors (each with the brands that work on it). */
export const architecture = lang =>
  resolve(
    {
      brands: BRANDS,
      supplyChain: SUPPLY_CHAIN,
      corridors: CORRIDORS.map(corridor => ({ ...corridor, brands: BRANDS.filter(brand => brand.corridors.includes(corridor.id)).map(brand => brand.id) })),
    },
    lang,
  );
