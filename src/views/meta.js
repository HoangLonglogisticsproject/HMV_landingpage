// Page titles and descriptions, shared by every route's metadata (src/next/seo.ts), so both
// builds emit the same values. Titles are without the " | HMV Global" suffix that both add. Pages framed by
// DetailLayout also use them as their visible heading and lead; Supply Chain and product pages keep their nav label or
// product name as the heading, and Trade Solutions its own hero (data/tradeSolutions.js), since their titles target buyer
// search intent.
import { baseUrl, copy } from '@/data/hmv';
import { companyFacts } from '@/data/company/companyFacts';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { insightsName } from '@/data/articles/insights';
import { passionFruitMeta, PRODUCT_ID as PASSION_FRUIT } from '@/data/passion-fruit/passionFruitPages';
import { productPages } from '@/data/productPages';
import { privacyCopy } from '@/data/company/privacy';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation';
import { regulationCopy } from '@/data/regulations';
import { articleCopy } from './article/copy';

const HOME = {
  en: {
    title: 'Agricultural Trade, International Sourcing & Logistics from Vietnam',
    description: 'HMV Global: agricultural supply from Vietnam and Cambodia, sourcing on request and logistics services, coordinated through one commercial point of contact.',
  },
  vi: {
    title: 'Thương mại nông sản, tìm nguồn quốc tế & logistics từ Việt Nam',
    description: 'HMV Global: nguồn nông sản Việt Nam và Campuchia, tìm nguồn theo yêu cầu và dịch vụ logistics, điều phối qua một đầu mối thương mại.',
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

// The brand is appended once by pageMetadata (one ' | HMV Global' suffix, decision D-06), so the title carries the page's own words.
const CONTACT = {
  en: {
    title: 'Contact – Agricultural Trading & Logistics Inquiries',
    description: 'Contact HMV Global: send an agricultural sourcing inquiry or a logistics shipment inquiry and our commercial team will review it with you.',
  },
  vi: {
    title: 'Liên hệ – Thu mua nông sản và Logistics',
    description: 'Liên hệ HMV Global: gửi yêu cầu thu mua nông sản hoặc yêu cầu vận chuyển logistics, đội ngũ thương mại sẽ xem xét và trao đổi cùng bạn.',
  },
};
export const contactMeta = lang => CONTACT[lang];
const SUPPLY_CHAIN = {
  en: {
    title: 'Integrated Supply Chain: From Sourcing to Delivery',
    description: 'How HMV Global connects agricultural trade, sourcing and logistics: sourcing, quality, documents and shipment coordinated through one point of contact.',
  },
  vi: {
    title: 'Chuỗi cung ứng tích hợp: từ nguồn hàng đến giao hàng',
    description: 'Cách HMV Global kết nối thương mại nông sản, tìm nguồn và logistics: nguồn hàng, chất lượng, chứng từ và lô hàng được điều phối qua một đầu mối thương mại.',
  },
};
export const supplyChainMeta = lang => SUPPLY_CHAIN[lang];
const TRADE_SOLUTIONS = {
  en: {
    title: 'Sourcing & International Trade: From Sourcing to Trade Execution',
    description: 'HMV Global sources on request across B2B product groups and organises the trade: commercial negotiation, contract coordination, documentation and execution.',
  },
  vi: {
    title: 'Tìm nguồn & Thương mại quốc tế: từ nguồn cung đến giao dịch',
    description: 'HMV Global tìm nguồn theo yêu cầu cho nhiều nhóm hàng B2B và tổ chức giao dịch: đàm phán thương mại, điều phối hợp đồng, chứng từ và thực hiện.',
  },
};
export const tradeSolutionsMeta = lang => TRADE_SOLUTIONS[lang];
const STRATEGIC_PROJECTS = {
  en: {
    title: 'Strategic Projects: Wind & Solar Energy (Exploratory)',
    description: 'Renewable-energy projects in Vietnam: advice on project opportunities and investor connections, exploratory and kept apart from HMV’s business lines.',
  },
  vi: {
    title: 'Dự án chiến lược: điện gió & điện mặt trời (đang tìm hiểu)',
    description: 'Dự án năng lượng tái tạo tại Việt Nam: tư vấn cơ hội dự án và kết nối nhà đầu tư, đang ở giai đoạn tìm hiểu, tách biệt với các mảng kinh doanh của HMV.',
  },
};
export const strategicProjectsMeta = lang => STRATEGIC_PROJECTS[lang];
export const activitiesMeta = lang => ({ title: copy[lang].activities, description: copy[lang].fieldText });
export const regulationsMeta = lang => ({ title: regulationCopy[lang].title, description: regulationCopy[lang].intro });
export const privacyMeta = lang => ({ title: privacyCopy[lang].title, description: privacyCopy[lang].intro });

const INSIGHTS = {
  en: 'HMV Insights: logistics, commercial and agricultural intelligence for importers, exporters and industrial buyers trading with Vietnam.',
  vi: 'Góc nhìn HMV: kiến thức logistics, thương mại và nông sản cho doanh nghiệp xuất nhập khẩu và người mua công nghiệp giao thương với Việt Nam.',
};
export const insightsMeta = lang => ({ title: insightsName[lang], description: INSIGHTS[lang] });

// No brand suffix here: both builds add " | HMV Global" (decision D-06). Logistics is an operational capability
// inside HMV Global's supply-chain execution, not a standalone service offer; the page supports agricultural trade.
const LOGISTICS = {
  en: {
    title: 'Logistics, Customs & Port Coordination in Vietnam',
    description: 'Explore HMV Global’s customs and port coordination approach, cross-border logistics and trade intelligence for business shipments and agricultural supply chains.',
  },
  vi: {
    title: 'Logistics, hải quan và điều phối giao nhận tại cảng',
    description: 'Tìm hiểu giải pháp điều phối hải quan, giao nhận tại cảng, logistics xuyên biên giới và kiến thức thương mại dành cho doanh nghiệp của HMV Global.',
  },
};
export const logisticsMeta = lang => LOGISTICS[lang];
// The Vietnam–Cambodia consolidation page: its own heading (the page's h1), so the title is its search title only.
export const consolidationMeta = lang => vnCambodiaConsolidation[lang].seo;

const PACKAGING = {
  en: {
    title: 'Packaging & Ocean Freight Logistics',
    description: 'Operational evidence of export packaging standards, ISPM 15 palletization, mechanized forklift cross-docking, and container transport to EU & US ports.',
  },
  vi: {
    title: 'Quy cách đóng gói và vận chuyển xuất khẩu',
    description: 'Thực tế năng lực đóng gói hàng hóa, bọc màng co pallet ISPM 15, xếp dỡ cơ giới và vận chuyển container đường biển an toàn xuất khẩu sang EU & Mỹ.',
  },
};
export const packagingMeta = lang => PACKAGING[lang];

// `product` is undefined only for an unknown id, which the routes answer with a 404.
// Titles follow wholesale sourcing intent; the EN product name is title-cased ("Cavendish bananas" → "Cavendish Bananas").
// Products with a buyer page (data/productPages.js) carry their own title and description; golden passion fruit one per
// buyer `segment` (export, foodservice, retail).
export const productMeta = (lang, product, segment) => {
  if (!product) return { title: copy[lang].notfound, description: copy[lang].chainText };
  if (product.id === PASSION_FRUIT) return passionFruitMeta(lang, segment);
  const seo = productPages[product.id]?.seo[lang];
  if (seo) return seo;
  if (lang === 'vi') {
    return {
      title: `${product.vi} Việt Nam cho nhu cầu thu mua B2B`,
      description: `Nguồn ${product.vi} Việt Nam cho khách hàng B2B — ${product.subVi}. Trao đổi dạng hàng, thông số, đóng gói, yêu cầu thị trường đích và điều kiện thương mại.`,
    };
  }
  return {
    title: `Vietnam ${product.en.replace(/\b\w/g, c => c.toUpperCase())} Sourcing for Wholesale Buyers`,
    description: `${product.en} sourcing from Vietnam for wholesale buyers — ${product.subEn}. Discuss product form, specifications, packaging, destination requirements and commercial terms.`,
  };
};

export const notFoundMeta = { title: 'Page not found', description: 'Return to HMV Global.' };

// The brand architecture's pages (data/ecosystem/ecosystem.js): the titles target search intent, the descriptions are
// the pages' own summaries where they fit the 160 characters.
const ECOSYSTEM_TITLES = {
  en: {
    ecosystem: 'HMV Global Business Lines: Agricultural Trade, Sourcing & Logistics',
    'agri-trade': 'Agricultural Trade: Vietnam & Cambodia Supply for B2B Buyers',
    'commerce-cargo': 'Cargo Program for Fulfillment Companies (in Development)',
    corridors: 'Trade Corridors: U.S., Vietnam & Cambodia',
  },
  vi: {
    ecosystem: 'Các mảng kinh doanh HMV Global: nông sản, tìm nguồn & logistics',
    'agri-trade': 'Thương mại nông sản: nguồn hàng Việt Nam & Campuchia cho B2B',
    'commerce-cargo': 'Chương trình cargo cho doanh nghiệp fulfillment (đang phát triển)',
    corridors: 'Hành lang thương mại: Hoa Kỳ, Việt Nam & Campuchia',
  },
};
const ECOSYSTEM_DESCRIPTION = {
  en: 'HMV Global’s three business lines, agricultural trade, sourcing and international trade, and logistics services, connected by one integrated supply chain.',
  vi: 'Ba mảng kinh doanh của HMV Global: thương mại nông sản, tìm nguồn và thương mại quốc tế, dịch vụ logistics, kết nối bằng một chuỗi cung ứng tích hợp.',
};
export const ecosystemMeta = lang => ({ title: ECOSYSTEM_TITLES[lang].ecosystem, description: ECOSYSTEM_DESCRIPTION[lang] });
/** The business line with its page under /ecosystem (Agricultural Trade), or the cargo program (`commerce-cargo`). */
export const lineMeta = (lang, id) => {
  const c = ecosystem(lang);
  const page = id === c.commerceCargo.id ? c.commerceCargo : c.lines.find(line => line.id === id);
  return { title: ECOSYSTEM_TITLES[lang][id], description: page.summary };
};
export const corridorsMeta = lang => ({ title: ECOSYSTEM_TITLES[lang].corridors, description: ecosystem(lang).corridorsPage.lead });
export const corridorMeta = (lang, id) => {
  const corridor = ecosystem(lang).corridors.find(entry => entry.id === id);
  return { title: lang === 'vi' ? `Hành lang thương mại ${corridor.name}` : `${corridor.name} Trade Corridor`, description: corridor.summary };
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

/** JSON-LD as a string that is safe inside <script>. */
const jsonLd = data => JSON.stringify({ '@context': 'https://schema.org', ...data }).replaceAll('<', String.raw`\u003c`);

/** Organization and WebSite, for the home page of each language. */
export const siteJsonLd = () =>
  jsonLd({
    '@graph': [
      ORGANIZATION_FACTS,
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
