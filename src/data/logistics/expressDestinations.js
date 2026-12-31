// What the site shows of the nine destinations HMV puts first for parcels (destinations.js FEATURED): a photograph of a place people know (another
// photograph takes another file name: image caches go by the name), and
// the official page on parcels from abroad. An illustration of the country, never an office or a lane of HMV's. Whether HMV takes a request
// there is giftSeason.js's. HMV states conditions of its own for the U.S. and Canada alone (giftParcels.js); for the others it names the
// authority and checks each item.
// Photographs: CC0, their sources in docs/architecture/IMAGE_ASSET_DEBT.md. Addresses opened on 2027-01-01.
import { resolve } from '@/data/localized.js';
import { FEATURED, destinationName } from './destinations';

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);

const SHOWN = {
  US: { file: 'golden-gate-bridge', height: 682, place: t('Golden Gate Bridge, San Francisco', 'Cầu Cổng Vàng, San Francisco'), rules: ['U.S. Customs and Border Protection', 'https://www.cbp.gov/travel/us-citizens/know-before-you-go/gifts'] },
  GB: { file: 'tower-bridge', height: 683, place: t('Tower Bridge, London', 'Cầu Tháp, London'), rules: ['GOV.UK', 'https://www.gov.uk/goods-sent-from-abroad'] },
  AU: { file: 'sydney-harbour-bridge', height: 576, place: t('Sydney Harbour Bridge', 'Cầu cảng Sydney'), rules: ['Australian Border Force', 'https://www.abf.gov.au/buying-online/buying-online'] },
  CA: { file: 'peyto-lake', height: 683, place: t('Peyto Lake, Alberta', 'Hồ Peyto, Alberta'), rules: ['Canada Border Services Agency', 'https://www.cbsa-asfc.gc.ca/import/postal-postale/menu-eng.html'] },
  KR: { file: 'gyeongbokgung', height: 683, place: t('Gyeongbokgung Palace, Seoul', 'Cung Gyeongbokgung, Seoul'), rules: ['Korea Customs Service', 'https://www.customs.go.kr/english/main.do'] },
  JP: { file: 'mount-fuji', height: 683, place: t('Mount Fuji and the Chureito Pagoda', 'Núi Phú Sĩ và chùa Chureito'), rules: ['Japan Customs', 'https://www.customs.go.jp/english/summary/import.htm'] },
  SG: { file: 'marina-bay', height: 683, place: t('Marina Bay, Singapore', 'Vịnh Marina, Singapore'), rules: ['Singapore Customs', 'https://www.customs.gov.sg/personal-shipment/buying-from-overseas/courier-postal-procedures/'] },
  DE: { file: 'brandenburg-gate', height: 683, place: t('Brandenburg Gate, Berlin', 'Cổng Brandenburg, Berlin'), rules: ['Zoll', 'https://www.zoll.de/EN/Private-individuals/Postal_consignments_internet_order/Shipments-from-a-non-EU-country/Duties-and-taxes/Gifts/gifts_node.html'] },
  FR: { file: 'eiffel-tower', height: 683, place: t('Eiffel Tower, Paris', 'Tháp Eiffel, Paris'), rules: ['Douane française', 'https://www.douane.gouv.fr/fiche/recevoir-un-colis-envoye-par-un-particulier'] },
};

/** The nine, in their order: name, photograph (its file in public/media) and official page. */
export const expressDestinations = lang => FEATURED.map(id => {
  const { file, height, place, rules: [authority, url] } = SHOWN[id];
  return { id, name: destinationName(id, lang), place: place(lang), photo: { file: `destinations/${file}.webp`, width: 1024, height }, rules: { authority, url } };
});

const copy = {
  title: t('Where is your family?', 'Người thân của bạn ở nước nào?'),
  text: t('Nine destinations HMV advises and quotes on. Choose one and the request form opens with it.', 'Chín điểm đến HMV nhận tư vấn và báo giá. Chọn một nước, biểu mẫu sẽ điền sẵn nước đó.'),
  /** What a card says, by season.js requestOf. */
  ask: { lane: t('Ask for a quotation', 'Hỏi báo giá'), check: t('Check this route', 'Kiểm tra tuyến'), closed: t('Not taking requests now', 'Đang tạm ngưng nhận') },
  elsewhere: t('Somewhere else? HMV checks the route first.', 'Gửi nước khác? HMV kiểm tra tuyến trước.'),
  other: t('Find another country', 'Tìm nước khác'),
  photos: t('Photographs illustrate the destinations. HMV has no office there.', 'Ảnh minh họa điểm đến, không phải văn phòng của HMV.'),
  rules: t('Official rules on parcels from abroad', 'Quy định chính thức về bưu phẩm từ nước ngoài'),
};
export const expressWords = lang => resolve(copy, lang);
