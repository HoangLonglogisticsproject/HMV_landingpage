// The URL slugs of the bundled articles, by article id: all that the locale URL contract (i18n/routes.js, in the JavaScript of
// every page) needs of them. The articles (articles.js) take their slug from here, so their text stays out of the browser.
import { MARKET_ARTICLE } from '../cassava/cassavaChinaMarket.js';

/** @type {Record<string, { en: string, vi: string }>} */
export const ARTICLE_SLUGS = {
  'cassava-market-2026': MARKET_ARTICLE,
  'cassava-import-guide': { en: 'importing-dried-cassava-chips-from-vietnam', vi: 'huong-dan-nhap-khau-san-lat-kho-tu-viet-nam' },
  'cassava-ethanol-guide': { en: 'dried-cassava-chips-ethanol-procurement-guide', vi: 'san-lat-kho-cho-san-xuat-ethanol' },
  'cassava-quality-guide': { en: 'dried-cassava-chips-quality-procurement-guide', vi: 'chat-luong-san-lat-kho-huong-dan-thu-mua' },
  'passion-fruit-eu': { en: 'exporting-passion-fruit-eu', vi: 'xuat-khau-chanh-day-eu' },
  'tropical-logistics': { en: 'optimizing-tropical-logistics', vi: 'toi-uu-hoa-logistics' },
  'circular-agriculture': { en: 'circular-agriculture', vi: 'nong-nghiep-khep-kin' },
  'port-release-guide': { en: 'cargo-arrived-at-port-not-released', vi: 'hang-ve-cang-chua-lay-duoc' },
  'dem-det-storage-guide': { en: 'demurrage-detention-storage-charges', vi: 'phi-dem-det-storage' },
  'fob-cif-buyer-guide': { en: 'fob-vs-cif-buyer-guide', vi: 'fob-va-cif-khac-nhau-the-nao' },
  'supplier-quotation-guide': { en: 'comparing-agricultural-supplier-quotations', vi: 'so-sanh-bao-gia-nha-cung-cap-nong-san' },
  'supply-agreement-guide': { en: 'negotiating-long-term-agricultural-supply-agreements', vi: 'dam-phan-hop-dong-cung-ung-nong-san-dai-han' },
};
