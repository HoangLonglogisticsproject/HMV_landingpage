// The words of the gift service's campaign on the homepage (features/gift-parcels/HomeEvent.jsx) and of its short request form
// (GiftInquiry.jsx), the form of every day of the year. The headline is the owner's (2026-12-31): "Gửi Tết Việt, gần nhau hơn." Nothing here
// promises a route, an arrival before Tết, a price or a flight: HMV answers each request.
import { LANES, SEASON } from './giftSeason';
import { resolve } from '@/data/localized.js';
import { destinationName, placeIn, placesIn } from './destinations';

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);

/** The two lines of the headline, the second in the accent face; `season`: a parcel may still arrive before Tết. */
export const campaignTitle = (lang, season) => (season
  ? t(['A gift of Tết,', 'a little closer.'], ['Gửi Tết Việt,', 'gần nhau hơn.'])
  : t(['A gift from home,', 'a little closer.'], ['Gửi quà Việt,', 'gần nhau hơn.']))(lang);

const photoAlt = t('A mother and daughter in áo dài place a gift box in a parcel, beside apricot blossom', 'Hai mẹ con mặc áo dài xếp hộp quà vào thùng, bên cành mai vàng');
const photoNote = t('Illustration', 'Ảnh minh họa');
/** The family photograph of the season, on the homepage and on the gift page alike. */
export const familyPhoto = lang => ({ alt: photoAlt(lang), note: photoNote(lang) });

/** What the campaign offers, naming the first destinations HMV takes a request for now (`ids`): one that is stopped is never named. */
export const campaignText = (lang, ids) => t(`Gifts and personal parcels from Vietnam to ${placesIn(ids, lang, 'many other countries')}. HMV advises and quotes first.`,
  `Gửi quà, đồ cá nhân từ Việt Nam đến ${placesIn(ids, lang, 'nhiều nước khác')}. HMV tư vấn và báo giá trước.`)(lang);
/** The same where the site takes parcels both ways, in the owner's words (2027-01-02); `ids`: countries HMV takes requests for in both directions. */
export function twoWayText(lang, ids) {
  const named = ids.map(id => placeIn(id, 'vi')).join(', ');
  const abroad = named ? `${named} cùng nhiều quốc gia khác` : 'nhiều quốc gia';
  return t(`Send gifts and personal parcels both ways between Vietnam and ${placesIn(ids, 'en', 'many other countries')}.`,
    `Gửi quà và hàng cá nhân hai chiều giữa Việt Nam và ${abroad}.`)(lang);
}

const event = {
  brand: 'HMV Global Logistics',
  name: t('Tết 2027', SEASON.name.vi),
  title: { season: lang => campaignTitle(lang, true), after: lang => campaignTitle(lang, false) },
  /** On a phone, where the countries are further down. */
  choose: t('Choose a country', 'Chọn nước nhận'),
  send: { season: t('Send a Tết gift', 'Gửi quà Tết'), after: t('Send a gift', 'Gửi quà quốc tế') },
  status: t('Ask about a parcel', 'Hỏi tình trạng kiện'),
  days: t('days', 'ngày'),
  until: t('until Tết', 'đến mùng Một Tết'),
  clock: t('Vietnam time.', 'Giờ Việt Nam.'),
  waiting: t('The last handover depends on the route.', 'Hạn giao kiện tùy từng tuyến.'),
  /** Once no lane may still reach the family before Tết. */
  after: t('A parcel sent now may arrive after Tết.', 'Kiện gửi từ nay có thể đến sau Tết.'),
  deadline: t('Last handover:', 'Hạn giao kiện:'),
  business: t('Business cargo?', 'Hàng của doanh nghiệp?'),
  quote: t('Get a freight quotation', 'Nhận báo giá vận chuyển'),
  lanes: Object.keys(LANES).filter(id => LANES[id].listed).map(id => ({ id, name: lang => destinationName(id, lang) })),
  from: t('Sending from', 'Gửi từ'),
  vietnam: t('Vietnam', 'Việt Nam'),
  to: t('Where does your family live?', 'Người thân của bạn ở đâu?'),
  featured: t('Express destinations', 'Điểm đến chuyển phát nhanh'),
  need: t('To ask for a price, HMV only needs the country and the kind of gift.', 'Để hỏi giá, bạn chỉ cần nơi nhận và loại quà.'),
  go: { lane: t('Advice and quotation', 'Tư vấn & báo giá'), check: t('Check this route', 'Kiểm tra tuyến'), closed: t('See details', 'Xem chi tiết') },
  family: t('Living abroad? Ask your family to send', 'Bạn ở nước ngoài? Nhờ người thân gửi'),
  /** Both ways, once the page of parcels from and to Vietnam may be shown (src/next/homeEvent.tsx). */
  parcels: {
    way: { legend: t('Direction', 'Chiều gửi'), out: t('From Vietnam', 'Gửi từ Việt Nam'), in: t('To Vietnam', 'Gửi về Việt Nam') },
    sender: t('Which country is it sent from?', 'Kiện gửi từ nước nào?'),
    go: t('Describe the parcel', 'Khai kiện hàng'),
    need: t('You see how it is charged before leaving any contact details.', 'Bạn xem cách tính cước trước khi để lại thông tin liên hệ.'),
    /** On a phone, where both questions are further down. */
    choose: t('Choose a route', 'Chọn tuyến gửi'),
    family: t('In Vietnam? Ask your family abroad to send', 'Bạn ở Việt Nam? Nhờ người thân gửi về'),
  },
};
/** The season's campaign on the homepage. */
export const giftEvent = lang => resolve(event, lang);

const states = {
  /** What HMV does with a request to a destination, by season.js requestOf; `place` as the page names it. */
  lane: t('HMV takes requests for advice and quotations.', 'HMV đang nhận tư vấn và báo giá.'),
  check: t('HMV checks whether this route can be served, then contacts you.', 'HMV kiểm tra khả năng vận chuyển của tuyến này rồi liên hệ với bạn.'),
  closed: t('HMV is not taking requests for this destination at the moment.', 'HMV đang tạm ngưng nhận yêu cầu cho điểm đến này.'),
  /** The same of parcels to Vietnam, where the country is the one they leave from. */
  closedIn: t('HMV is not taking parcels from this country to Vietnam at the moment.', 'HMV đang tạm ngưng nhận hàng từ nước này về Việt Nam.'),
  pending: t('Schedule and last handover to be confirmed.', 'Lịch và hạn giao kiện chờ xác nhận.'),
  season: t(time => `Last handover for Tết: ${time}, Vietnam time.`, time => `Hạn giao kiện trước Tết: ${time}, giờ Việt Nam.`),
  late: t('The last handover for Tết has passed. A gift would arrive after Tết.', 'Đã qua hạn giao kiện trước Tết. Quà sẽ đến sau Tết.'),
  full: t('No room left before Tết. A gift would arrive after Tết.', 'Đã hết tải trước Tết. Quà sẽ đến sau Tết.'),
};
export const laneWords = lang => resolve(states, lang);

const picker = {
  placeholder: t('Type a country', 'Nhập tên nước'),
  other: t('Somewhere else', 'Nơi khác'),
  none: t('Nothing by that name. Choose “Somewhere else” and write it.', 'Không có tên này. Bạn chọn “Nơi khác” rồi ghi rõ.'),
};
export const pickerWords = lang => resolve(picker, lang);

const form = {
  to: t('Where is the gift going?', 'Quà gửi đến đâu?'),
  place: t('Name of the place', 'Tên nơi nhận'),
  role: t('Who is asking?', 'Bạn là ai?'),
  roles: { sender: t('I’m sending from Vietnam', 'Tôi gửi từ Việt Nam'), family: t('I’m abroad, my family is sending', 'Tôi ở nước ngoài, nhờ người thân gửi') },
  kinds: t('What would you like to send?', 'Bạn muốn gửi gì?'),
  kindsNote: t('Choose all that apply.', 'Có thể chọn nhiều loại.'),
  kind: {
    clothes: t('Áo dài, clothing', 'Áo dài, quần áo'),
    paper: t('Cards, paper decorations', 'Thiệp, đồ trang trí giấy'),
    dry: t('Packaged dry food', 'Thực phẩm khô đóng gói'),
    animal: t('With meat, egg, dairy or bird’s nest', 'Có thịt, trứng, sữa, yến'),
    personal: t('Personal or student belongings', 'Đồ cá nhân, đồ du học'),
    documents: t('Documents', 'Tài liệu, chứng từ'),
    other: t('Something else, or not sure', 'Món khác hoặc chưa rõ'),
  },
  excluded: t('Not taken: medicine, nicotine, flammable, dangerous or counterfeit goods.', 'Không nhận: thuốc, nicotine, hàng dễ cháy, nguy hiểm hoặc hàng giả.'),
  animalUS: t('HMV’s U.S. service does not take items with meat, egg, dairy or bird’s nest. Untick this group to send the rest.', 'Tuyến đi Mỹ không nhận món có thịt, trứng, sữa hoặc yến. Bạn bỏ chọn nhóm này để gửi yêu cầu cho các món còn lại.'),
  more: t('Add details, if you know them', 'Thêm chi tiết, nếu đã biết'),
  items: t('Items and quantities', 'Tên món, số lượng'),
  itemsHint: t('e.g. 2 áo dài, 1 box of candied fruit', 'VD: 2 áo dài, 1 hộp mứt'),
  kg: t('Packed weight (kg)', 'Cân nặng cả bì (kg)'),
  origin: t('Leaving from (province or city)', 'Gửi từ tỉnh, thành phố'),
  zip: t('Postal code at the destination', 'Mã bưu chính nơi nhận'),
  ask: t('What do you need?', 'Bạn cần gì?'),
  asks: { quote: t('A quotation', 'Nhận báo giá'), advice: t('Advice first', 'Hỏi tư vấn trước') },
  name: t('Your name', 'Tên của bạn'),
  channel: t('How should HMV reach you?', 'HMV liên hệ bạn qua đâu?'),
  channels: { phone: t('Phone call', 'Điện thoại'), zalo: 'Zalo', whatsapp: 'WhatsApp', email: 'Email' },
  reach: { phone: t('Phone number, with country code', 'Số điện thoại, kèm mã quốc gia'), email: t('Email address', 'Địa chỉ email') },
  consent: t('HMV may process this inquiry and reply to me.', 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.'),
  messaging: t(app => `HMV may contact me on ${app} about this inquiry.`, app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.`),
  recipient: t('Please leave out the recipient’s name, phone number and home address.', 'Vui lòng chưa ghi tên, số điện thoại hoặc địa chỉ nhà của người nhận.'),
  send: { quote: t('Request a quotation', 'Gửi yêu cầu báo giá'), advice: t('Ask HMV for advice', 'Gửi yêu cầu tư vấn'), check: t('Ask HMV to check this route', 'Nhờ HMV kiểm tra tuyến') },
  sending: t('Sending…', 'Đang gửi…'),
  simulate: t('Try sending (review copy)', 'Gửi thử (bản xem trước)'),
  simulated: t('Simulated. Nothing was sent to HMV. This is how HMV would record it:', 'Đã mô phỏng. Chưa có gì gửi tới HMV. HMV sẽ ghi nhận như sau:'),
  notBooking: t('A request is not a booking. HMV confirms the route, schedule and cost before you hand anything over.', 'Gửi yêu cầu chưa phải là đặt chỗ. HMV xác nhận tuyến, lịch và chi phí trước khi bạn giao kiện.'),
  off: t('This form is not taking requests at the moment.', 'Biểu mẫu này hiện chưa nhận yêu cầu.'),
  offLink: t('Write to HMV on the contact page', 'Gửi cho HMV tại trang liên hệ'),
  errors: {
    to: t('Choose a destination.', 'Chọn nơi nhận quà.'),
    place: t('Write the name of the place.', 'Ghi tên nơi nhận.'),
    placeListed: t('This place belongs to a country of the list. Please choose that country above.', 'Nơi này thuộc một nước có trong danh sách. Vui lòng chọn nước đó ở ô phía trên.'),
    laneNotOpen: states.closed,
    role: t('Choose who is asking.', 'Chọn vai trò của bạn.'),
    kinds: t('Choose at least one group.', 'Chọn ít nhất một nhóm.'),
    kg: t('Enter a weight above 0, e.g. 2.5.', 'Nhập cân nặng lớn hơn 0, VD: 2,5.'),
    'contact.name': t('Enter your name.', 'Nhập tên của bạn.'),
    channel: t('Choose one way to reach you.', 'Chọn một cách liên hệ.'),
    'contact.phone': t('Check the phone number.', 'Kiểm tra lại số điện thoại.'),
    'contact.email': t('Check the email address.', 'Kiểm tra lại email.'),
    'consent.contact': t('This consent is required.', 'Cần có sự đồng ý này.'),
    'consent.messaging': t('Agree to be contacted on this app, or choose another way.', 'Đồng ý để HMV liên hệ qua ứng dụng này, hoặc chọn cách khác.'),
  },
  next: {
    title: t('After you send', 'Sau khi bạn gửi'),
    steps: [
      { title: t('HMV reads your request', 'HMV xem yêu cầu'), text: t('The route, the items and what the destination asks for.', 'Tuyến gửi, món quà và điều kiện của nơi nhận.') },
      { title: t('A person contacts you', 'Nhân viên liên hệ với bạn'), text: t('The way you chose, with advice, what to correct, or a quotation.', 'Qua kênh bạn chọn, để tư vấn, báo giá hoặc hỏi thêm điều còn thiếu.') },
      { title: t('You decide', 'Bạn quyết định'), text: t('You hand the parcel over only once HMV has confirmed the route, schedule and cost.', 'Bạn chỉ giao kiện sau khi HMV xác nhận tuyến, lịch và chi phí.') },
    ],
  },
  sent: {
    title: t('Your request has been sent', 'Yêu cầu đã được gửi'),
    reference: t('This is your inquiry reference, not a tracking number. A parcel gets its tracking number once HMV has taken it.', 'Đây là mã tư vấn, chưa phải mã vận đơn. Kiện chỉ có mã vận đơn sau khi HMV nhận hàng.'),
    wait: t('Please do not hand the parcel over before HMV confirms it.', 'Vui lòng chưa giao kiện cho đến khi HMV xác nhận.'),
    another: t('Send another request', 'Gửi yêu cầu khác'),
  },
};
export const requestWords = lang => resolve(form, lang);
