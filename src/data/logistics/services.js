// The four services of HMV Global Logistics, as /logistics lists them (the owner, 2027-01-01). Two serve different customers and keep lists of
// their own: commercial freight goes to freight.js FREIGHT_MARKETS; parcels of individuals to destinations.js FEATURED and, once HMV has
// checked the route, anywhere. A parcel to a country is never said to be a freight lane there. Long Thanh is a plan: it is not named.
import { resolve } from '@/data/localized.js';
import { FREIGHT, quotePath } from './freight.js';

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);
/** The address of the parcels' page is given by the page: it is shown only while that page is open. */
export const EXPRESS = 'express';

const copy = {
  title: t('Four services', 'Bốn nhóm dịch vụ'),
  items: [
    { id: 'freight', to: FREIGHT.on ? '#freight' : quotePath(), title: t('International Freight Forwarding', 'Vận tải quốc tế'), who: t('For businesses', 'Dành cho doanh nghiệp'),
      text: t('Ocean and air cargo for the U.S. and six other markets.', 'Đường biển và hàng không cho tuyến Mỹ và sáu thị trường khác.'), link: t('See the markets', 'Xem thị trường') },
    { id: 'customs', to: quotePath({ need: 'customs', from: 'logistics' }), title: t('Customs Clearance', 'Thủ tục hải quan'), who: t('For businesses', 'Dành cho doanh nghiệp'),
      text: t('Documents and declarations for cargo at Cat Lai, Dong Nai, Tay Ninh and Tan Son Nhat.', 'Hồ sơ và khai báo cho hàng qua Cát Lái, Đồng Nai, Tây Ninh và Tân Sơn Nhất.'), link: t('Ask about customs', 'Hỏi về hải quan') },
    { id: 'cross-border', to: '#cross-border', title: t('Cross-border Logistics & Transit', 'Xuyên biên giới và quá cảnh'), who: t('For businesses', 'Dành cho doanh nghiệp'),
      text: t('Vietnam–Cambodia road freight, consolidation and transit.', 'Đường bộ, gom hàng lẻ và quá cảnh Việt Nam – Campuchia.'), link: t('See the corridor', 'Xem tuyến Campuchia') },
    { id: EXPRESS, to: '', title: t('International Express & Personal Parcels', 'Chuyển phát nhanh quốc tế'), who: t('For individuals and families', 'Dành cho cá nhân, gia đình'),
      text: t('Gifts, personal belongings and documents from Vietnam to family abroad.', 'Gửi quà, đồ cá nhân, tài liệu từ Việt Nam cho người thân ở nước ngoài.'), link: t('Send a parcel', 'Gửi bưu kiện') },
  ],
};
/** The parcels of individuals, once the page of both directions may be shown (src/next/pageOpen.ts). */
const twoWay = {
  text: t('From Vietnam or to Vietnam: describe the parcel, see how it is charged, register it yourself.', 'Gửi từ Việt Nam hoặc về Việt Nam: tự khai kiện, xem cách tính cước và đăng ký.'),
  link: t('Send a parcel', 'Gửi hàng quốc tế'),
};
/** @param {string} lang @param {boolean} [parcels] that page is open */
export function logisticsServices(lang, parcels = false) {
  const { title, items } = resolve(copy, lang);
  return { title, items: parcels ? items.map(item => (item.id === EXPRESS ? { ...item, ...resolve(twoWay, lang) } : item)) : items };
}
