// Page titles and descriptions, shared by every route's metadata (src/next/seo.ts), so both
// languages emit the same kind of values. Titles are without the " | HMV Global" suffix that pageMetadata adds, but a brand's, which end with its own name. Each page
// answers one search intent, and no two pages lead with the same one: the home page the parent brand, a brand page its
// service, a catalogue page a product group, a product page the product (docs/architecture/SEO_KEYWORD_MAP.md, checked by
// tests/unit/views/keyword-map.test.js). The visible h1 is the page's own; it never contradicts the title.
import { absoluteUrl } from '@/i18n/absoluteUrl';
import { jsonLd } from '@/lib/jsonLd';
import { baseUrl, copy } from '@/data/hmv';
import { companyFacts } from '@/data/company/companyFacts';
import { architecture } from '@/data/ecosystem/architecture';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { insightsName } from '@/data/articles/insights';
import { passionFruitMeta, PRODUCT_ID as PASSION_FRUIT } from '@/data/passion-fruit/passionFruitPages';
import { productPages } from '@/data/productPages';
import { privacyCopy } from '@/data/company/privacy';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation';
import { giftCopy } from '@/data/logistics/giftParcels';
import { statusCopy } from '@/data/logistics/parcelStatus';
import { parcelWords } from '@/data/logistics/parcels';
import { articleCopy } from './article/copy';

const HOME = {
  en: {
    title: 'International B2B Trade & Supply Chain Ecosystem',
    description: 'HMV Global is a B2B ecosystem for international trade: agricultural supply, international freight and customs, global sourcing and fulfillment partnerships.',
  },
  vi: {
    title: 'Hệ sinh thái thương mại B2B & chuỗi cung ứng quốc tế',
    description: 'HMV Global là hệ sinh thái B2B cho thương mại quốc tế: nguồn cung nông sản, vận tải quốc tế và hải quan, tìm nguồn toàn cầu, hợp tác fulfillment.',
  },
};
export const homeMeta = lang => HOME[lang];

// `state` is the page state of src/next/content.ts. Until the page is ready (CMS mode) the heading is the nav label.
export const aboutMeta = (lang, state) =>
  state.status === 'ready'
    ? {
        title: state.page.seo?.title || state.page.content.hero.title,
        description: state.page.seo?.description || state.page.content.hero.lead,
      }
    : { title: copy[lang].about, description: '' };

const CONTACT = {
  en: {
    title: 'Contact Us: Products, Shipments, Sourcing & Partnerships',
    description: 'Contact HMV Global about agricultural products, an international shipment, a product to source or a fulfillment partnership. Each request has its own form.',
  },
  vi: {
    title: 'Liên hệ: mua nông sản, vận chuyển, tìm nguồn & hợp tác',
    description: 'Liên hệ HMV Global về nông sản, lô hàng quốc tế cần vận chuyển, sản phẩm cần tìm nguồn hoặc hợp tác fulfillment. Mỗi nhu cầu có biểu mẫu riêng.',
  },
};
export const contactMeta = lang => CONTACT[lang];
// The capability the four brands share, never a brand of its own.
const SUPPLY_CHAIN = {
  en: {
    title: 'Logistics & Supply Chain Coordination from Vietnam',
    description: 'Freight quotes for the U.S., Indonesia, Singapore, Malaysia, Taiwan, Korea and Canada, and the supply chain coordination HMV’s four brands share.',
  },
  vi: {
    title: 'Điều phối logistics & chuỗi cung ứng từ Việt Nam',
    description: 'Báo giá vận chuyển Hoa Kỳ, Indonesia, Singapore, Malaysia, Đài Loan, Hàn Quốc, Canada, cùng năng lực điều phối chuỗi cung ứng của bốn thương hiệu HMV.',
  },
};
export const supplyChainMeta = lang => SUPPLY_CHAIN[lang];
const STRATEGIC_PROJECTS = {
  en: {
    title: 'Strategic Projects: Wind & Solar Energy (Exploratory)',
    description: 'Renewable-energy projects in Vietnam: advice on project opportunities and investor connections, exploratory and kept apart from HMV’s four brands.',
  },
  vi: {
    title: 'Dự án chiến lược: điện gió & điện mặt trời (đang tìm hiểu)',
    description: 'Dự án năng lượng tái tạo tại Việt Nam: tư vấn cơ hội dự án và kết nối nhà đầu tư, đang ở giai đoạn tìm hiểu, tách biệt với bốn thương hiệu của HMV.',
  },
};
export const strategicProjectsMeta = lang => STRATEGIC_PROJECTS[lang];
export const activitiesMeta = lang => ({ title: copy[lang].activities, description: copy[lang].fieldText });
const REGULATIONS = {
  en: {
    title: 'Vietnam Plant Quarantine & Food Safety Regulations',
    description: 'Vietnamese circulars, notices and official letters on plant quarantine and imported-food safety inspection, with the original documents to read online.',
  },
  vi: {
    title: 'Quy định kiểm dịch thực vật & an toàn thực phẩm nhập khẩu',
    description: 'Thông tư, thông báo và công văn về kiểm dịch thực vật và kiểm tra nhà nước về an toàn thực phẩm hàng xuất nhập khẩu, kèm bản gốc để tra cứu.',
  },
};
export const regulationsMeta = lang => REGULATIONS[lang];
export const privacyMeta = lang => ({ title: privacyCopy[lang].title, description: privacyCopy[lang].intro });

const INSIGHTS = {
  en: {
    title: 'HMV Insights: Vietnam Trade & Logistics Guides',
    description: 'Logistics, commercial and agricultural guides for importers, exporters and industrial buyers trading with Vietnam, from HMV Global.',
  },
  vi: {
    title: 'Góc nhìn HMV: kiến thức xuất nhập khẩu & logistics',
    description: 'Kiến thức logistics, thương mại và nông sản cho doanh nghiệp xuất nhập khẩu và người mua công nghiệp giao thương với Việt Nam, từ HMV Global.',
  },
};
export const insightsMeta = lang => INSIGHTS[lang];

// The Vietnam–Cambodia consolidation page: its own heading (the page's h1), so the title is its search title only.
export const consolidationMeta = lang => vnCambodiaConsolidation[lang].seo;

// Gift parcels: `season`, whether the page may still speak of Tết; `ids`, the destinations it names (features/gift-parcels/season.js).
export const giftsMeta = (lang, season, ids) => giftCopy(lang, season, ids).seo;
export const statusMeta = lang => statusCopy(lang).seo;
export const parcelsMeta = lang => parcelWords(lang).seo;

const PACKAGING = {
  en: {
    title: 'Export Packaging, ISPM 15 Pallets & Container Loading',
    description: 'How export cargo is packed: ISPM 15 pallets, cartons, strapping and batch labels, then container loading and sealing, agreed with the buyer per shipment.',
  },
  vi: {
    title: 'Đóng gói xuất khẩu, pallet ISPM 15 & đóng container',
    description: 'Hàng xuất khẩu được đóng gói thế nào: pallet ISPM 15, thùng carton, dây đai và nhãn lô hàng, đóng và niêm phong container, thống nhất theo từng lô hàng.',
  },
};
export const packagingMeta = lang => PACKAGING[lang];

// The catalogue of HMV Global AgriTrade: the whole of it, a product group each, then the products. A group's page takes the group's
// intent ("fresh fruit supplier"), never a product's ("Cavendish banana supplier").
const CATALOGUE = {
  en: {
    title: 'Product Catalogue: Vietnamese Fruit, Spices & Cassava',
    description: 'The HMV Global AgriTrade catalogue: golden passion fruit, Cavendish bananas, dragon fruit, spices, cashew nuts, dried cassava chips and tapioca starch.',
  },
  vi: {
    title: 'Danh mục sản phẩm: trái cây, gia vị, sắn Việt Nam',
    description: 'Danh mục HMV Global AgriTrade: chanh dây vàng, chuối Cavendish, thanh long, gia vị, hạt điều, sắn lát khô và tinh bột sắn, kèm quy cách cần nêu khi hỏi giá.',
  },
};
export const catalogueMeta = lang => CATALOGUE[lang];
const CATEGORY = {
  'fresh-fruit': {
    en: {
      title: 'Vietnam Fresh Fruit Supplier for Importers',
      description: 'Golden passion fruit, Cavendish bananas and dragon fruit for importers and distributors: the maturity, size, packing and documents to agree.',
    },
    vi: {
      title: 'Trái cây tươi Việt Nam cho nhà nhập khẩu & phân phối',
      description: 'Chanh dây vàng, chuối Cavendish và thanh long cho nhà nhập khẩu, phân phối: độ chín, kích cỡ, quy cách đóng gói và chứng từ cần thống nhất.',
    },
  },
  'spices-cashew-nuts': {
    en: {
      title: 'Vietnam Spice & Cashew Supplier for Food Manufacturers',
      description: 'Pepper, cinnamon, star anise and cashew kernels for food manufacturers and distributors: the grades, tests and documents to agree before you order.',
    },
    vi: {
      title: 'Gia vị & hạt điều Việt Nam cho nhà sản xuất thực phẩm',
      description: 'Tiêu, quế, hồi và nhân điều cho nhà sản xuất thực phẩm, nhà phân phối: phân hạng, kiểm nghiệm và chứng từ cần thống nhất trước khi đặt hàng.',
    },
  },
  'cassava-starch': {
    en: {
      title: 'Cassava Chips & Tapioca Starch for Industrial Buyers',
      description: 'Choose between dried cassava chips and tapioca starch for feed, starch, bioethanol, food or industrial use, and see what to specify for each.',
    },
    vi: {
      title: 'Sắn lát khô & tinh bột sắn cho người mua công nghiệp',
      description: 'Chọn sắn lát khô hay tinh bột sắn cho thức ăn chăn nuôi, sản xuất tinh bột, bioethanol, thực phẩm hoặc công nghiệp, và các điểm cần nêu quy cách.',
    },
  },
};
export const categoryMeta = (lang, id) => CATEGORY[id][lang];

// Titles follow the wholesale buyer's search ("... supplier in Vietnam"). Products with a buyer page (data/productPages.js)
// carry their own title and description; golden passion fruit one per buyer `segment` (export, foodservice, retail).
const PRODUCT = {
  bananas: {
    en: {
      title: 'Cavendish Banana Supplier in Vietnam for Wholesale Buyers',
      description: 'Green Cavendish bananas from Vietnam for importers, ripening rooms and distributors: agree maturity at loading, carton weight and the cold chain first.',
    },
    vi: {
      title: 'Nhà cung cấp chuối Cavendish Việt Nam cho người mua B2B',
      description: 'Chuối Cavendish Việt Nam còn xanh cho nhà nhập khẩu, kho dú chín và nhà phân phối: độ chín khi xếp hàng, quy cách thùng và chuỗi lạnh cần thống nhất.',
    },
  },
  'dragon-fruit': {
    en: {
      title: 'Dragon Fruit Supplier in Vietnam for Wholesale Buyers',
      description: 'White or red-flesh dragon fruit from Vietnam for importers and distributors: fruit weight, grade, packing and the treatment your market asks for.',
    },
    vi: {
      title: 'Nhà cung cấp thanh long Việt Nam cho người mua B2B',
      description: 'Thanh long Việt Nam ruột trắng, ruột đỏ cho nhà nhập khẩu và phân phối: trọng lượng, phân hạng, đóng gói và biện pháp xử lý theo thị trường đến.',
    },
  },
  spices: {
    en: {
      title: 'Vietnam Spice Supplier: Pepper, Cinnamon & Star Anise',
      description: 'Vietnamese pepper, cinnamon and star anise, whole, broken or ground, for spice packers and food manufacturers: grade, moisture and food-safety tests.',
    },
    vi: {
      title: 'Nhà cung cấp gia vị Việt Nam: tiêu, quế, hồi',
      description: 'Tiêu, quế, hồi Việt Nam dạng nguyên, vỡ hoặc xay cho đơn vị đóng gói và nhà sản xuất thực phẩm: phân hạng, độ ẩm và kiểm nghiệm an toàn thực phẩm.',
    },
  },
  nuts: {
    en: {
      title: 'Vietnam Cashew Nut Supplier for Wholesale Buyers',
      description: 'Vietnamese cashew nuts for roasters, snack makers and distributors: whole, split or broken kernels, moisture, defect tolerance and packing to agree.',
    },
    vi: {
      title: 'Nhà cung cấp hạt điều Việt Nam cho người mua B2B',
      description: 'Hạt điều Việt Nam cho nhà rang, nhà sản xuất snack và nhà phân phối: nhân nguyên, vỡ đôi hay vỡ mảnh, độ ẩm, tỷ lệ lỗi và quy cách đóng gói.',
    },
  },
  'tapioca-starch': {
    en: {
      title: 'Tapioca Starch Supplier in Vietnam for Food & Industry',
      description: 'Tapioca starch from Vietnam for food manufacturers and paper, textile or adhesive makers: start from the application, then viscosity, whiteness and packing.',
    },
    vi: {
      title: 'Nhà cung cấp tinh bột sắn Việt Nam cho người mua B2B',
      description: 'Tinh bột sắn Việt Nam cho nhà sản xuất thực phẩm, giấy, dệt và keo dán: bắt đầu từ ứng dụng, rồi thống nhất độ nhớt, độ trắng và quy cách bao.',
    },
  },
};
// `product` is undefined only for an unknown id, which the routes answer with a 404.
export const productMeta = (lang, product, segment) => {
  if (!product) return { title: copy[lang].notfound, description: '' };
  if (product.id === PASSION_FRUIT) return passionFruitMeta(lang, segment);
  return productPages[product.id]?.seo[lang] ?? PRODUCT[product.id][lang];
};

export const notFoundMeta = { title: 'Page not found', description: 'Return to HMV Global.' };

// The brand architecture's pages (data/ecosystem): Our Ecosystems, a landing page per brand, the trade corridors. A brand's
// title is the service it answers for and its name; the parent brand's own intent stays with the home page.
const ECOSYSTEM = {
  en: {
    title: 'Our Ecosystems: One Parent Brand, Four B2B Brands',
    description: 'How the four brands of HMV Global (AgriTrade, Logistics, Sourcing and Commerce Network) work together, and what the parent brand coordinates.',
  },
  vi: {
    title: 'Hệ sinh thái HMV: một thương hiệu mẹ, bốn thương hiệu B2B',
    description: 'Bốn thương hiệu của HMV Global (AgriTrade, Logistics, Sourcing, Commerce Network) phối hợp ra sao, và phần việc thương hiệu mẹ điều phối.',
  },
};
export const ecosystemMeta = lang => ECOSYSTEM[lang];
const BRAND = {
  'agri-trade': {
    en: {
      title: 'Vietnam Agricultural Products Supplier | HMV Global AgriTrade',
      description: 'Vietnamese fruit, spices, cashew and cassava for B2B buyers. We organise raw material, processing, quality checks, export packing and documents.',
    },
    vi: {
      title: 'Nhà cung ứng nông sản Việt Nam cho B2B | HMV Global AgriTrade',
      description: 'Trái cây, gia vị, hạt điều và sắn Việt Nam cho người mua B2B. HMV tổ chức nguyên liệu, chế biến, kiểm tra chất lượng, đóng gói, chứng từ xuất khẩu.',
    },
  },
  'border-trade': {
    en: {
      title: 'International Freight & Customs, U.S. Focus | HMV Global Logistics',
      description: 'Ocean and air freight quotes with a focus on the U.S. market. Customs, transit and LTL consolidation by road between Vietnam and Cambodia.',
    },
    vi: {
      title: 'Vận tải quốc tế chuyên tuyến Mỹ & hải quan | HMV Global Logistics',
      description: 'Báo giá đường biển, hàng không chuyên tuyến Mỹ, cùng hải quan, quá cảnh và gom hàng lẻ đường bộ Việt Nam – Campuchia.',
    },
  },
  sourcing: {
    en: {
      title: 'Global Sourcing Company in Vietnam | HMV Global Sourcing',
      description: 'Supplier sourcing, negotiation and procurement support for B2B buyers across product groups, then contract, document and delivery coordination from Vietnam.',
    },
    vi: {
      title: 'Tìm nguồn hàng & nhà cung cấp B2B quốc tế | HMV Global Sourcing',
      description: 'Dịch vụ tìm nhà cung cấp, đàm phán và hỗ trợ mua hàng quốc tế cho doanh nghiệp ở nhiều nhóm hàng, kèm điều phối hợp đồng, chứng từ và giao hàng.',
    },
  },
  'commerce-network': {
    en: {
      title: 'B2B Cargo & Fulfillment Network | HMV Global Commerce Network',
      description: 'Cross-border cargo and fulfillment partnerships for fulfillment companies, dropshipping service providers and e-commerce operators. A network in development.',
    },
    vi: {
      title: 'Mạng lưới cargo & fulfillment B2B | HMV Global Commerce Network',
      description: 'Hợp tác cargo và fulfillment xuyên biên giới cho doanh nghiệp fulfillment, dịch vụ dropshipping và vận hành thương mại điện tử. Mạng lưới đang phát triển.',
    },
  },
};
export const brandMeta = (lang, id) => BRAND[id][lang];
export const corridorsMeta = lang => ({
  title: lang === 'vi' ? 'Hành lang thương mại: Hoa Kỳ, Việt Nam & Campuchia' : 'Trade Corridors: U.S., Vietnam & Cambodia',
  description: ecosystem(lang).corridorsPage.lead,
});
export const corridorMeta = (lang, id) => {
  const corridor = ecosystem(lang).corridors.find(entry => entry.id === id);
  return { title: corridor.title, description: corridor.summary };
};

// `state` is an article resolution; without an article the title is the status message (CMS mode).
/** @param {'en' | 'vi'} lang @param {{ status: string, article?: object }} state */
export const articleMeta = (lang, { status, article }) =>
  article
    ? { title: article.metaTitle, description: article.description }
    : { title: articleCopy[lang].status[status]?.[0] || insightsName[lang], description: '' };

// Structured data holds only the owner-approved facts of the register (data/company/companyFacts.js): the legal name, the brand,
// the website, the tax ID and the two addresses (the registered one as `address`, the operating office as `location`). No
// people or titles, no phone number or mailbox (the management contact is not a sales ContactPoint), no certifications,
// ratings, social profiles, facilities or testimonials. An Article's publisher is the core of it (no addresses repeated).
const { legalName, brand, taxId, operatingOffice, registeredAddress } = companyFacts;
const ORGANIZATION = {
  '@type': 'Organization',
  '@id': `${baseUrl}/#organization`,
  name: legalName.en,
  alternateName: brand,
  url: baseUrl,
  logo: `${baseUrl}/favicon.png`,
};
const postal = address => ({ '@type': 'PostalAddress', ...address });
const ORGANIZATION_FACTS = {
  ...ORGANIZATION,
  legalName: legalName.en,
  taxID: taxId,
  address: postal(registeredAddress.structured),
  location: { '@type': 'Place', name: 'Operating office', address: postal(operatingOffice.structured) },
};

/** Organization, with its four brands as the page names them, and WebSite: for the home page of each language. */
export const siteJsonLd = lang =>
  jsonLd({
    '@graph': [
      {
        ...ORGANIZATION_FACTS,
        brand: architecture(lang).brands.map(({ name, positioning, path }) => ({ '@type': 'Brand', name, description: positioning, url: absoluteUrl(path, lang) })),
      },
      { '@type': 'WebSite', '@id': `${baseUrl}/#website`, name: 'HMV Global', url: baseUrl, inLanguage: ['en', 'vi'], publisher: { '@id': ORGANIZATION['@id'] } },
    ],
  });

/** Article structured data: the CMS author when there is one, else the organization. */
export const articleJsonLd = (lang, a) =>
  jsonLd({
    '@type': 'Article',
    headline: a.title,
    datePublished: a.date.iso,
    // Only where the article records a real modification (data/articles/commercialIntelligenceArticles.js `modified`): never today's date.
    dateModified: a.date.modified,
    inLanguage: lang,
    image: a.image ? new URL(a.image.src, baseUrl).href : undefined,
    author: a.author ? { '@type': 'Person', name: a.author } : ORGANIZATION,
    publisher: ORGANIZATION,
  });
