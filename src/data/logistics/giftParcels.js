// The gift parcel page (/send-gifts-from-vietnam, /vi/gui-qua-tu-viet-nam) and the lines that lead to it from the homepage, the logistics
// pages and Contact: a service for individuals and families of the brand of customs and freight (/logistics), never a B2B form.
// The parcel always leaves from Vietnam, whoever asks. `season`: whether the site may still speak of Tết (features/gift-parcels/season.js);
// without it the same page is the year-round gift service. The destinations it names are the lanes that stand (season.js namedOf).
// Nothing here promises acceptance, a price, customs clearance or a date: HMV checks each parcel first.
import { familyPhoto } from './giftCampaign';
import { LANES, SEASON } from './giftSeason';
import { destinationName } from './destinations';
import { resolve } from '@/data/localized.js';
import { own } from '@/lib/own';

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);
/** A text for the season and one for the rest of the year. */
const either = (tet, regular) => season => (season ? tet : regular);

const THE = { US: 'the US', GB: 'the UK' };
const placeIn = (id, lang) => (lang === 'en' && own(THE, id)) || destinationName(id, lang);
/** A destination, then several, in a sentence: "the US and Canada", "Mỹ và Canada". */
const inWords = (ids, lang) => new Intl.ListFormat(lang === 'vi' ? 'vi' : 'en-GB').format(ids.map(id => placeIn(id, lang)));
const LISTED = Object.keys(LANES).filter(id => LANES[id].listed !== false);

const seasonal = {
  seo: {
    title: either(
      t(first => `Send Tết Gifts from Vietnam to ${first} and Worldwide`, first => `Gửi quà Tết từ Việt Nam đi ${first} và các nước`),
      t(first => `Send Gifts from Vietnam to ${first} and Worldwide`, first => `Gửi quà từ Việt Nam đi ${first} và các nước`),
    ),
    description: either(
      t(places => `Send Tết gifts from Vietnam to family in ${places}, or another country. HMV advises and quotes before you pack.`,
        places => `Gửi quà Tết từ Việt Nam cho người thân ở ${places} hoặc nước khác. HMV tư vấn và báo giá trước khi bạn đóng gói.`),
      t(places => `Send gifts from Vietnam to family in ${places}, or another country. HMV advises and quotes before you pack.`,
        places => `Gửi quà từ Việt Nam cho người thân ở ${places} hoặc nước khác. HMV tư vấn và báo giá trước khi bạn đóng gói.`),
    ),
  },
  crumb: either(t('Send Tết gifts', 'Gửi quà Tết'), t('Send gifts from Vietnam', 'Gửi quà từ Việt Nam')),
  eyebrow: either(t(`HMV Global Logistics · ${SEASON.name.en}`, `HMV Global Logistics · ${SEASON.name.vi}`), t('HMV Global Logistics · International Express', 'HMV Global Logistics · Chuyển phát nhanh quốc tế')),
  h1: either(t('Send Tết gifts from Vietnam to loved ones worldwide', 'Gửi quà Tết từ Việt Nam đến khắp thế giới'), t('Send gifts from Vietnam to loved ones worldwide', 'Gửi quà từ Việt\u00a0Nam đến khắp thế\u00a0giới')),
  tagline: t('Something from home, wherever they are.', 'Gửi chút quà quê nhà cho người ở xa.'),
  photoAlt: either(lang => familyPhoto(lang).alt, t('A parcel ready to be sent', 'Kiện quà đã gói, sẵn sàng gửi đi')),
};

const content = {
  lead: t('Tell HMV where your family lives and what you would like to send. A person advises and quotes for nine main destinations, and looks into the route for any other country.',
    'Cho HMV biết người thân ở đâu và bạn muốn gửi gì. Nhân viên HMV tư vấn, báo giá cho chín điểm đến chính và kiểm tra tuyến nếu bạn gửi nước khác.'),
  cta: t('Send a request', 'Gửi yêu cầu'),
  what: t('What can I send?', 'Món nào gửi được?'),
  photoNote: lang => familyPhoto(lang).note,
  request: {
    title: t('Tell HMV about your gift', 'Cho HMV biết món quà của bạn'),
    text: t('About a minute. No company details, no account.', 'Khoảng một phút. Không cần tên công ty hay tài khoản.'),
  },
  gifts: {
    title: t('What you could send', 'Những món có thể cân nhắc gửi'),
    text: t('Each country has its own rules. HMV looks at your items for the destination before you pack.', 'Mỗi nước có quy định riêng. HMV xem từng món theo nơi nhận trước khi bạn đóng thùng.'),
    items: [
      { title: t('Áo dài, clothing, fabric accessories', 'Áo dài, quần áo, phụ kiện vải'), text: t('Fold them flat. Note the material and how many.', 'Gấp phẳng, ghi chất liệu và số lượng.') },
      { title: t('Cards and paper decorations', 'Thiệp và đồ trang trí giấy'), text: t('Pack them between stiff cards so the corners hold.', 'Kẹp giữa hai tấm bìa cứng để không gãy góc.') },
      { title: t('Candied fruit, tea, nuts and other packaged dry food', 'Mứt, trà, hạt và thực phẩm khô đóng gói'), text: t('Keep the original label with ingredients, origin and expiry date. HMV checks each product.', 'Giữ nhãn gốc có thành phần, xuất xứ, hạn dùng. HMV xem từng sản phẩm.') },
      { title: t('Handicrafts and souvenirs', 'Đồ thủ công, quà lưu niệm'), text: t('Say what they are made of. Wood, bamboo or feathers may need another look.', 'Ghi rõ chất liệu. Gỗ, tre hoặc lông vũ có thể cần kiểm tra thêm.') },
      { title: t('Personal and student belongings', 'Đồ cá nhân, đồ cho du học sinh'), text: t('Say what is new and what is used. Ask first about anything with a battery.', 'Ghi rõ đồ mới hay đã dùng. Đồ có pin, bạn hỏi HMV trước.') },
      { title: t('Documents', 'Tài liệu, chứng từ'), text: t('Say what kind and how many pages. HMV confirms how they travel.', 'Cho biết loại giấy tờ và số trang. HMV xác nhận cách gửi.') },
      { title: t('With meat, egg, dairy or bird’s nest', 'Món có thịt, trứng, sữa hoặc yến sào'), text: t('Not taken to the U.S. For other countries, ask before you buy.', 'Tuyến đi Mỹ không nhận. Với nước khác, bạn hỏi HMV trước khi mua.') },
      { title: t('Outside this service', 'Không nhận'), text: t('Medicine, nicotine, flammable, dangerous or counterfeit goods.', 'Thuốc, nicotine, hàng dễ cháy, nguy hiểm hoặc hàng giả.') },
    ],
  },
  status: {
    title: t('Already handed a parcel to HMV?', 'Bạn đã giao kiện cho HMV?'),
    text: t('Send us the code on your receipt and the logistics team looks up where it is.', 'Gửi mã trên biên nhận, đội Logistics sẽ kiểm tra kiện đang ở đâu.'),
    link: t('Ask about a parcel', 'Hỏi tình trạng kiện'),
  },
  preview: t('Review copy. Nothing you enter is sent to HMV.', 'Bản xem trước. Thông tin bạn nhập không được gửi tới HMV.'),
  previewSends: t('Test copy with the intake on. What you send is recorded where this server is set to.', 'Bản thử đang bật tiếp nhận. Yêu cầu gửi tại đây được ghi theo cấu hình của máy chủ này.'),
  previewLanes: t('The lane states shown are examples for this review, not HMV’s schedule.', 'Trạng thái tuyến đang hiện là ví dụ để duyệt, không phải lịch của HMV.'),
  lanes: {
    names: { US: t('United States', 'Mỹ'), AU: t('Australia', 'Úc'), CA: t('Canada', 'Canada') },
    states: {
      pending: t('Schedule to be confirmed', 'Chờ xác nhận lịch'),
      season: t('Taking inquiries for Tết', 'Đang nhận tư vấn gửi Tết'),
      full: t('Full before Tết', 'Đã hết tải trước Tết'),
      late: t('Past the last handover for Tết', 'Đã qua hạn giao kiện trước Tết'),
      regular: t('Taking inquiries', 'Đang nhận tư vấn'),
      closed: t('Closed for now', 'Tạm đóng tuyến'),
    },
    /** Operations have confirmed the lane, and the site takes no request yet. */
    ready: {
      season: t('Tết schedule confirmed. Online requests are not open yet.', 'Đã có lịch trước Tết. Chưa mở nhận yêu cầu trực tuyến.'),
      regular: t('Schedule confirmed. Online requests are not open yet.', 'Đã có lịch. Chưa mở nhận yêu cầu trực tuyến.'),
    },
    waitlist: t('Taking names for a departure after Tết', 'Nhận đăng ký chờ lịch sau Tết'),
    advice: t('Taking questions and quotation requests', 'Nhận tư vấn và báo giá'),
    regular: t('Ordinary parcels are still taken', 'Vẫn nhận gửi theo dịch vụ thường'),
    notTaking: t('HMV is still confirming the schedule. Use this page to check your items and prepare your inquiry. No parcel is taken yet.', 'HMV đang xác nhận lịch từng tuyến. Bạn có thể kiểm tra món quà và soạn sẵn nội dung. HMV chưa nhận kiện ở bước này.'),
    notOpen: t('HMV is not taking online requests at the moment. You can still check your items and prepare your message.', 'Hiện HMV chưa nhận yêu cầu trực tuyến. Bạn vẫn có thể kiểm tra món quà và soạn sẵn nội dung.'),
    cutoff: t(time => `Last handover for Tết: ${time}, Vietnam time`, time => `Hạn giao kiện trước Tết: ${time}, giờ Việt Nam`),
  },
  check: {
    title: t('Check each item first (U.S. and Canada)', 'Kiểm tra từng món trước (Mỹ và Canada)'),
    text: t('Two minutes, no account. You see what to correct, what cannot go, and the next step.', 'Khoảng hai phút, không cần tài khoản. Bạn sẽ biết điều gì cần sửa, món nào không gửi được và bước tiếp theo.'),
    /** Only while a request can be sent: said before anything is typed. */
    reply: t('To hear back from HMV, you leave your name and an email address or a phone number at the last step.', 'Để HMV phản hồi, bạn để lại tên và email hoặc số điện thoại ở bước cuối.'),
    /** While none can: said here too, for those the homepage sends straight to the form. */
    prepare: t('HMV takes no requests yet, so check your items and prepare the text first.', 'HMV chưa nhận yêu cầu lúc này, bạn kiểm tra và soạn sẵn nội dung trước.'),
    required: t('Fields marked * are needed for the check. The rest can follow.', 'Mục có dấu * cần cho bước kiểm tra. Phần còn lại có thể bổ sung sau.'),
    route: t('Where is the gift going? *', 'Quà gửi đến nước nào? *'),
    elsewhere: t('Another country? Use the request form at the top of this page.', 'Gửi nước khác? Bạn dùng biểu mẫu yêu cầu ở đầu trang.'),
    role: t('Who is asking? *', 'Bạn là ai? *'),
    roles: { sender: t('I’m sending from Vietnam', 'Tôi gửi từ Việt Nam'), family: t('My family is sending to me', 'Tôi nhờ người thân gửi') },
    hinted: t('From the link you opened', 'Theo liên kết bạn vừa mở'),
    zip: {
      '': t('Postal code *', 'Mã bưu chính nơi nhận *'),
      US: t('Delivery ZIP code *', 'Mã ZIP nơi nhận *'),
      AU: t('Australian postcode *', 'Mã bưu chính Úc *'),
      CA: t('Canadian postal code *', 'Mã bưu chính Canada *'),
    },
    address: t('Delivery address type *', 'Loại địa chỉ giao hàng *'),
    choose: t('Select', 'Chọn'),
    addresses: { street: t('Home or business address', 'Địa chỉ nhà hoặc cơ quan'), box: t('PO Box', 'Hộp thư PO Box'), unsure: t('Not sure yet', 'Chưa rõ') },
    parcel: t('Parcel', 'Kiện'),
    parcelNote: t('List every item. One item that cannot go stops the whole parcel, so check each one.', 'Ghi từng món. Chỉ một món không gửi được cũng giữ cả kiện lại, nên hãy kiểm tra từng món.'),
    kind: t('Item category *', 'Nhóm hàng *'),
    kinds: {
      clothes: t('Áo dài, clothing, fabric accessories', 'Áo dài, quần áo, phụ kiện vải'),
      paper: t('Cards, paper decorations', 'Thiệp, đồ trang trí bằng giấy'),
      dry: t('Packaged dry food', 'Thực phẩm khô đóng gói'),
      animal: t('Contains meat, egg, dairy or bird’s nest', 'Có thịt, trứng, sữa hoặc yến sào'),
      other: t('Something else, or not sure', 'Món khác hoặc chưa rõ'),
      excluded: t('Medicine, nicotine, flammable, dangerous or counterfeit goods', 'Thuốc, nicotine, hàng dễ cháy, nguy hiểm hoặc hàng giả'),
    },
    name: t('Item and quantity', 'Tên món, số lượng'),
    nameHint: t('e.g. 1 red áo dài', 'VD: 1 áo dài đỏ'),
    item: t('Item', 'Món'),
    addItem: t('Add an item', 'Thêm món'),
    removeItem: t('Remove this item', 'Bỏ món này'),
    separate: t('Take this item out', 'Tách món này ra'),
    addParcel: t('Add another parcel', 'Thêm kiện khác'),
    removeParcel: t('Remove this parcel', 'Bỏ kiện này'),
    sizeLater: t('Add weight and size (optional)', 'Thêm cân nặng, kích thước (nếu có)'),
    kg: t('Packed weight (kg)', 'Cân nặng cả bì (kg)'),
    size: t('Outside size (cm)', 'Kích thước ngoài (cm)'),
    sides: { l: t('Length', 'Dài'), w: t('Width', 'Rộng'), h: t('Height', 'Cao') },
    ready: t('Ready to hand over on', 'Ngày có thể giao kiện'),
    need: t('Preferred delivery date', 'Ngày mong nhận quà'),
    dateNote: t('Days follow the calendar in Vietnam.', 'Ngày tính theo lịch Việt Nam.'),
    submit: t('Check this shipment', 'Kiểm tra'),
    reset: t('Start again', 'Nhập lại'),
    fix: t('Please correct the marked fields.', 'Vui lòng sửa các mục được đánh dấu.'),
    separated: t('Taken out of the parcel', 'Đã tách khỏi kiện'),
    changed: t('What HMV takes for this destination has just changed. Nothing new was sent, and what you entered is still here: read the new status, then check again.', 'Tình trạng nhận của tuyến này vừa thay đổi. Chưa có gì được gửi thêm và thông tin bạn nhập vẫn còn. Hãy xem trạng thái mới rồi kiểm tra lại.'),
    locked: t('This item was found outside the service. Take it out; if the category was a mistake, add the item again.', 'Món này ngoài phạm vi nhận. Hãy tách món ra. Nếu chọn nhầm nhóm, bạn thêm lại món đó.'),
  },
  errors: {
    route: t('Choose the destination country.', 'Chọn nước nhận quà.'),
    role: t('Choose who is asking.', 'Chọn vai trò của bạn.'),
    zip: {
      US: t('Enter a 5-digit ZIP code or ZIP+4, e.g. 92683.', 'Nhập mã ZIP 5 số hoặc ZIP+4, VD: 92683.'),
      AU: t('Enter a 4-digit postcode, e.g. 3000 or 0800.', 'Nhập mã bưu chính 4 số, VD: 3000 hoặc 0800.'),
      CA: t('Enter all 6 characters, e.g. V6B 1A1.', 'Nhập đủ 6 ký tự, VD: V6B 1A1.'),
    },
    address: t('Choose the address type.', 'Chọn loại địa chỉ giao hàng.'),
    parcels: t('Describe at least one parcel, five at most.', 'Mô tả ít nhất một kiện, tối đa năm kiện.'),
    items: t('Add at least one item.', 'Thêm ít nhất một món.'),
    kind: t('Choose the category of this item.', 'Chọn nhóm cho món này.'),
    kg: t('Enter a weight above 0, e.g. 2.5.', 'Nhập cân nặng lớn hơn 0, VD: 2,5.'),
    dims: t('Enter all three sides, each above 0, or leave all three blank.', 'Nhập đủ ba cạnh lớn hơn 0 hoặc để trống cả ba.'),
    ready: t('Choose today or a later day.', 'Chọn hôm nay hoặc một ngày sau đó.'),
    need: t('Choose a day on or after the handover, not in the past.', 'Chọn ngày không sớm hơn ngày giao kiện và không ở quá khứ.'),
    name: t('Name this item, with its quantity.', 'Ghi tên và số lượng món này.'),
    origin: t('Enter the province or city in Vietnam.', 'Nhập tỉnh, thành phố gửi tại Việt Nam.'),
    needAfterTet: t('This is a waiting list for after Tết. Choose a day after Tết, or leave it blank.', 'Đây là danh sách chờ sau Tết. Chọn ngày từ mùng Một Tết trở đi hoặc để trống.'),
    regular: t('Tick this only if the ordinary service suits you.', 'Chỉ đánh dấu nếu bạn đồng ý gửi theo dịch vụ thường.'),
    waitlist: t('Tick this only if you want to wait for a departure after Tết.', 'Chỉ đánh dấu nếu bạn muốn đăng ký chờ chuyến sau Tết.'),
  },
  stops: {
    laneClosed: t('HMV has stopped taking parcels to this country for now, yours included. Please do not hand one over.', 'HMV đang tạm ngừng nhận kiện đi nước này, gồm cả kiện bạn vừa nhập. Vui lòng chưa giao kiện.'),
    box: t('This service does not deliver to PO boxes. Use a home or business address, then check again.', 'Dịch vụ không giao đến hộp thư PO Box. Hãy dùng địa chỉ nhà hoặc cơ quan rồi kiểm tra lại.'),
    area: t('This ZIP code is in Alaska or Hawaii, outside this service.', 'Mã ZIP này thuộc Alaska hoặc Hawaii, nằm ngoài phạm vi giao của dịch vụ.'),
    excluded: t('cannot be sent with this service. Take it out, then check the rest.', 'không gửi được qua dịch vụ này. Hãy tách ra rồi kiểm tra lại phần còn lại.'),
    animalUS: t('contains meat, egg, dairy or bird’s nest, which this US service does not take. Take it out, then check the rest.', 'có thịt, trứng, sữa hoặc yến sào, tuyến đi Mỹ này không nhận. Hãy tách ra rồi kiểm tra lại phần còn lại.'),
    oversize: t('is over the weight or size this service takes. Split it into smaller parcels.', 'vượt cân nặng hoặc kích thước dịch vụ này nhận. Hãy chia thành các kiện nhỏ hơn.'),
  },
  notes: {
    sizeCheck: t('The weight or size of a parcel is close to what the service refuses. HMV has to confirm it with the carrier, or you can split the parcel.', 'Có kiện gần mức hãng từ chối về cân nặng hoặc kích thước. HMV cần xác nhận với hãng, hoặc bạn chia nhỏ kiện.'),
    carrierAU: t('A parcel is over what Australia Post takes. HMV checks whether another service can carry it, or you can split it.', 'Có kiện vượt mức Australia Post nhận. HMV kiểm tra xem dịch vụ khác có nhận được không, hoặc bạn chia nhỏ kiện.'),
    surcharge: t('A parcel is large or heavy enough for a surcharge. HMV states it in the quotation.', 'Có kiện nặng hoặc cồng kềnh đến mức phát sinh phụ phí. HMV sẽ ghi rõ trong báo giá.'),
    label: t('Food: keep the original label and photograph the ingredients, origin and expiry date. HMV checks each product before you pack it with the rest.', 'Thực phẩm: giữ nhãn gốc, chụp rõ thành phần, xuất xứ và hạn dùng. HMV xem từng món trước khi bạn đóng chung.'),
    other: t('For an item you are unsure about, note what it is made of.', 'Với món chưa rõ nhóm, hãy ghi thêm chất liệu hoặc thành phần.'),
    address: t('Ask the recipient whether the address is a PO box. This service does not deliver to one.', 'Hỏi người nhận xem địa chỉ có phải PO Box không. Dịch vụ không giao đến PO Box.'),
    areaCheck: t('This ZIP code may be a military address or a U.S. territory. HMV must check whether it can be delivered to.', 'Mã ZIP này có thể là địa chỉ quân đội hoặc vùng lãnh thổ của Mỹ. HMV cần kiểm tra có giao được không.'),
    size: t('HMV needs the packed weight and three outside measurements of each parcel to work out the cost.', 'HMV cần cân nặng cả bì và ba cạnh ngoài của từng kiện để tính cước.'),
    cutoffDay: t(time => `The last handover for Tết is on the day you chose: ${time}, Vietnam time. HMV has to confirm that your parcel can still make it.`, time => `Hạn giao kiện trước Tết rơi đúng ngày bạn chọn: ${time}, giờ Việt Nam. HMV cần xác nhận kiện của bạn còn kịp hay không.`),
    beforeTet: t('Before Tết: HMV checks the handover deadline, the flights and local delivery before saying whether the date is possible.', 'Trước Tết: HMV kiểm tra hạn nhận, lịch bay và chặng giao cuối trước khi trả lời có kịp ngày hay không.'),
    sameDay: t('An international parcel cannot arrive the day it is handed over. Choose a later date.', 'Kiện quốc tế không thể đến trong ngày bàn giao. Hãy chọn ngày nhận muộn hơn.'),
    dates: t('Add the handover and preferred delivery dates when you know them.', 'Bổ sung ngày giao kiện và ngày mong nhận khi bạn đã biết.'),
  },
  aside: {
    title: t('Good to have at hand', 'Nên chuẩn bị sẵn'),
    items: [
      t('The postal code where the gift is going', 'Mã bưu chính nơi nhận'),
      t('The name and quantity of every item', 'Tên và số lượng từng món'),
      t('The packed weight and three outside measurements', 'Cân nặng cả bì và ba cạnh ngoài của thùng'),
      t('The day you would like it to arrive', 'Ngày bạn mong người thân nhận quà'),
    ],
    later: t('No name, phone number or home address of the recipient is needed.', 'Chưa cần tên, số điện thoại hay địa chỉ nhà của người nhận.'),
  },
  result: {
    stop: t('This cannot go as it is', 'Chưa thể gửi như hiện tại'),
    review: t('HMV needs to review this parcel', 'Cần HMV kiểm tra kiện này'),
    /** What becomes of the parcel just entered, where HMV does not take it as its sender meant. `missed`: only its own handover day is too late. */
    states: {
      pending: {
        title: t(place => `The schedule to ${place} is not confirmed yet`, place => `Tuyến ${place} chưa có lịch nhận kiện`),
        text: t('HMV is not taking this parcel yet.', 'HMV chưa nhận kiện này.'),
      },
      full: {
        title: t(place => `No room left to ${place} before Tết`, place => `Tuyến ${place} đã hết tải trước Tết`),
        text: t('This parcel cannot leave before Tết.', 'Kiện này không gửi được trước Tết.'),
      },
      late: {
        title: t(place => `The last handover to ${place} before Tết has passed`, place => `Tuyến ${place} đã qua hạn giao kiện trước Tết`),
        text: t('This parcel cannot leave before Tết.', 'Kiện này không gửi được trước Tết.'),
      },
      missed: {
        title: t(() => 'The handover day you chose is too late for Tết', () => 'Ngày giao kiện bạn chọn đã quá hạn trước Tết'),
        text: t(time => `The last handover for Tết is ${time}, Vietnam time. Handed over on your day, this parcel cannot leave before Tết.`, time => `Hạn giao kiện trước Tết là ${time}, giờ Việt Nam. Giao vào ngày bạn chọn thì kiện này không gửi được trước Tết.`),
      },
    },
    left: t('What you can still do', 'Bạn vẫn có thể'),
    options: {
      earlier: t('Hand the parcel over earlier, if you can: change the day and check again.', 'Giao kiện sớm hơn, nếu sắp xếp được: đổi ngày rồi kiểm tra lại.'),
      regular: t('Send it with the ordinary service. HMV gives the schedule after checking the parcel, and it may arrive after Tết.', 'Gửi theo dịch vụ thường. HMV báo lịch sau khi xem kiện, và quà có thể đến sau Tết.'),
      waitlist: t('Join the list for a departure after Tết. Its date is not confirmed.', 'Đăng ký chờ chuyến sau Tết. Lịch chuyến này chưa được xác nhận.'),
      advice: t('Send your request now for advice or a quotation. A person at HMV replies about the schedule. Nothing is booked yet.', 'Gửi yêu cầu ngay để được tư vấn hoặc báo giá. Nhân viên HMV sẽ trả lời về lịch gửi. Đây chưa phải là đặt chỗ.'),
      later: t('Prepare the text and send it to HMV from the contact page. The schedule after Tết is not confirmed yet.', 'Soạn sẵn nội dung và gửi cho HMV tại trang liên hệ. Lịch sau Tết chưa được xác nhận.'),
      pending: t('Prepare the text and send it to HMV from the contact page. The schedule is not confirmed yet.', 'Soạn sẵn nội dung và gửi cho HMV tại trang liên hệ. Lịch gửi chưa được xác nhận.'),
    },
    changeDay: t('Change the handover day', 'Đổi ngày giao kiện'),
    alsoNote: t('About this parcel', 'Lưu ý cho kiện này'),
    next: {
      send: t('Next step: send your request to HMV', 'Bước tiếp theo: gửi yêu cầu cho HMV'),
      draft: t('Next step: prepare your message', 'Bước tiếp theo: soạn sẵn nội dung'),
    },
    reviewText: t('Nothing here is outside the service at first sight. This is not an acceptance, a price or a delivery date.', 'Bước kiểm tra sơ bộ chưa thấy điều gì ngoài phạm vi. Đây chưa phải xác nhận nhận kiện, báo giá hay ngày giao.'),
    origin: t('Province or city in Vietnam the parcel leaves from *', 'Tỉnh, thành phố gửi tại Việt Nam *'),
    /** The customer's own word for an offer they did not come for. */
    agree: {
      regular: t('Send it with the ordinary service. I understand that it may arrive after Tết.', 'Tôi muốn gửi theo dịch vụ thường. Tôi hiểu quà có thể đến sau Tết.'),
      waitlist: t('Put me on the waiting list for a departure after Tết. I understand that its date is not confirmed.', 'Tôi muốn đăng ký chờ chuyến sau Tết. Tôi hiểu lịch chuyến này chưa được xác nhận.'),
    },
    prepare: t('Prepare inquiry', 'Soạn yêu cầu tư vấn'),
    prepareInstead: t('Get the text to copy instead', 'Lấy nội dung để sao chép'),
    draft: t('Your inquiry', 'Nội dung yêu cầu tư vấn'),
    copy: t('Copy inquiry', 'Sao chép nội dung'),
    copied: t('Copied. Not sent.', 'Đã sao chép. Yêu cầu chưa được gửi.'),
    manual: t('The text is selected. Use Copy on your device. Not sent.', 'Nội dung đã được chọn. Dùng lệnh Sao chép trên thiết bị. Yêu cầu chưa được gửi.'),
    sent: t('Your request has been sent', 'Yêu cầu đã được gửi'),
    sentNext: t('Keep this reference. HMV replies to the email address or phone number you left. Please do not hand the parcel over before HMV confirms it.', 'Bạn giữ lại mã này. HMV sẽ phản hồi qua email hoặc số điện thoại bạn để lại. Vui lòng chưa giao kiện cho đến khi HMV xác nhận.'),
    another: t('Check another parcel', 'Kiểm tra kiện khác'),
    notSent: t('Copying sends nothing. To reach HMV, use the “Send request” button above.', 'Sao chép không phải là gửi. Để HMV nhận được, bạn bấm nút “Gửi yêu cầu” ở trên.'),
    channel: t('This page does not take requests at the moment. Copy the text and send it to HMV from the contact page. Leave out the recipient’s name, phone number and home address for now.',
      'Trang này hiện chưa tiếp nhận yêu cầu trực tuyến. Bạn sao chép nội dung rồi gửi cho HMV tại trang liên hệ. Chưa cần ghi tên, số điện thoại hoặc địa chỉ nhà của người nhận.'),
    contact: t('Send it from the contact page', 'Gửi tại trang liên hệ'),
  },
  draft: {
    hello: t('Dear HMV Global team,', 'Kính gửi HMV Global,'),
    sender: t(place => `I would like to send a gift from Vietnam to ${place}.`, place => `Tôi muốn gửi quà từ Việt Nam đến ${place}.`),
    family: t(place => `My family in Vietnam would like to send me a gift in ${place}.`, place => `Tôi muốn nhờ gia đình gửi quà từ Việt Nam đến ${place}.`),
    places: { US: t('the United States', 'Mỹ'), AU: t('Australia', 'Úc'), CA: t('Canada', 'Canada') },
    post: t('Postal code', 'Mã bưu chính'),
    origin: t('Leaving from', 'Nơi gửi'),
    unsure: t('Address type still to be confirmed.', 'Loại địa chỉ giao hàng cần được xác minh.'),
    agreed: {
      regular: t('The ordinary service suits me, even if the parcel arrives after Tết.', 'Tôi đồng ý gửi theo dịch vụ thường, kể cả khi quà đến sau Tết.'),
      waitlist: t('Please put me on the waiting list for a departure after Tết.', 'Tôi muốn đăng ký chờ chuyến sau Tết.'),
    },
    ask: t('Please advise on the requirements, the schedule and the estimated total cost. Thank you.', 'Vui lòng tư vấn điều kiện nhận hàng, lịch vận chuyển và tổng chi phí dự kiến. Xin cảm ơn.'),
  },
  packing: {
    title: t('Before you seal the box', 'Trước khi dán thùng'),
    steps: [
      { title: t('List every item', 'Ghi đủ từng món'), text: t('Name, quantity and origin. For food, photograph the ingredients and the expiry date.', 'Tên, số lượng và xuất xứ. Với thực phẩm, chụp rõ thành phần và hạn dùng.') },
      { title: t('Weigh it packed', 'Cân sau khi đóng gói'), text: t('Box and padding included, in kilograms. Weigh each parcel on its own.', 'Tính cả thùng và vật chèn, theo kg. Cân riêng từng kiện.') },
      { title: t('Measure the outside', 'Đo mặt ngoài thùng'), text: t('Length, width and height in centimetres. A light, bulky box may be charged by volume.', 'Dài, rộng, cao theo cm. Thùng nhẹ nhưng cồng kềnh có thể tính cước theo thể tích.') },
      { title: t('Ask for the postal code', 'Hỏi mã bưu chính nơi nhận'), text: t('And whether it is a PO box. The street address is not needed yet.', 'Và hỏi đó có phải PO Box không. Chưa cần địa chỉ nhà.') },
    ],
  },
  routes: {
    title: t('What each destination asks for', 'Điều kiện của từng tuyến'),
    text: t('HMV’s own scope for this service. It is not legal advice, and customs in each country decides on its own.', 'Đây là phạm vi nhận của dịch vụ, không phải tư vấn pháp lý. Hải quan mỗi nước có quyết định riêng.'),
    US: t('5-digit ZIP code. No delivery to Alaska, Hawaii or PO boxes. Nothing containing meat, egg, dairy or bird’s nest.', 'Mã ZIP 5 số. Không giao đến Alaska, Hawaii và PO Box. Không nhận món có thịt, trứng, sữa hoặc yến sào.'),
    AU: t('4-digit postcode, leading 0 included. Keep the original label on food and anything made from plants. No PO boxes.', 'Mã bưu chính 4 số, giữ cả số 0 ở đầu. Giữ nhãn gốc với thực phẩm và món có nguồn gốc thực vật. Không giao đến PO Box.'),
    other: t('HMV checks each item against the rules of the destination before quoting. The conditions of the U.S. and Canada do not apply there.', 'HMV đối chiếu từng món với quy định của nơi nhận trước khi báo giá. Điều kiện của Mỹ và Canada không áp dụng cho nước khác.'),
    otherTitle: t('Every other destination', 'Các điểm đến khác'),
    CA: t('All 6 characters of the postal code. HMV checks the delivery area and any remote-area charge. No PO boxes.', 'Đủ 6 ký tự mã bưu chính. HMV kiểm tra vùng giao và phụ phí vùng xa nếu có. Không giao đến PO Box.'),
  },
  closing: {
    title: t('Ask before you pack', 'Hỏi trước khi đóng gói'),
    text: t('Where to and what: that is enough for HMV to start.', 'Chỉ cần nơi nhận và món quà là HMV bắt đầu kiểm tra được.'),
  },
};

const q = (question, answer) => ({ question, answer });
const faqTitle = t('Frequently asked questions', 'Câu hỏi thường gặp');
const FAQ = [
  q(t('I live abroad. Can I ask for my family?', 'Tôi ở nước ngoài, có thể hỏi thay gia đình không?'),
    t('Yes. Choose “I’m abroad, my family is sending” in the form. Your family can give you the weight, the measurements and photos of the labels. Agree on one person to talk to HMV about each parcel, so it is not counted twice.',
      'Được. Trong biểu mẫu, bạn chọn “Tôi ở nước ngoài, nhờ người thân gửi”. Người nhà gửi lại cho bạn cân nặng, kích thước và ảnh nhãn. Mỗi kiện nên có một người trao đổi với HMV để không bị hỏi trùng.')),
  q(t('Can I send cakes, candied fruit or other packaged food?', 'Có gửi được bánh, mứt và thực phẩm đóng gói không?'),
    t('Each product is checked by its ingredients, origin, packaging and expiry date. The US service does not take anything containing meat, egg, dairy or bird’s nest. Wait for HMV’s answer before packing food with other gifts.',
      'HMV xem từng món theo thành phần, xuất xứ, bao bì và hạn dùng. Tuyến đi Mỹ không nhận món có thịt, trứng, sữa hoặc yến sào. Hãy chờ HMV trả lời trước khi đóng chung với quà khác.')),
  q(t('What if the parcel holds several kinds of items?', 'Kiện có nhiều loại hàng thì sao?'),
    t('Tick every group that applies and list the items. If one cannot go, HMV tells you to take it out before you pack. Two boxes are two parcels.',
      'Bạn chọn mọi nhóm hàng có trong kiện và ghi tên từng món. Nếu một món không gửi được, HMV báo bạn tách ra trước khi đóng gói. Hai thùng là hai kiện.')),
  q(t('How is the cost worked out?', 'Cước được tính như thế nào?'),
    t('By the chargeable weight, the delivery area and the service. HMV quotes after checking the parcel, and says what is included, what is not, and who pays any tax.',
      'Theo khối lượng tính cước, vùng giao và loại dịch vụ. HMV báo giá sau khi kiểm tra kiện, ghi rõ phần đã gồm, phần chưa gồm và bên nào trả thuế nếu có.')),
];
const whereTo = places => q(t('Which countries can I send to?', 'Gửi được đến những nước nào?'),
  t(`HMV advises and quotes for ${places}. For any other country, send a request: HMV checks whether the route can be served and contacts you. That is not a promise that it can.`,
    `HMV tư vấn và báo giá cho ${places}. Với nước khác, bạn gửi yêu cầu để HMV kiểm tra tuyến rồi liên hệ lại. Đây chưa phải là cam kết phục vụ được.`));
const TET_FAQ = q(t('Will it arrive before Tết?', 'Có kịp trước Tết không?'),
  t('Give the date you would like it to arrive. HMV compares it with the flights, the space left and local delivery, then answers for your parcel. Customs checks can change any date.',
    'Bạn ghi ngày mong nhận. HMV đối chiếu với lịch bay, tải còn lại và chặng giao cuối rồi trả lời cho từng kiện. Việc kiểm tra hải quan có thể làm thay đổi lịch.'));
const REGULAR_FAQ = q(t('How long does it take?', 'Bao lâu thì nhận được quà?'),
  t('It depends on the handover day, the flight, customs and local delivery. Give the date you would like it to arrive and HMV answers for your parcel.',
    'Tùy ngày giao kiện, chuyến bay, thông quan và chặng giao cuối. Bạn ghi ngày mong nhận, HMV trả lời cho từng kiện.'));

/** The page's words in `lang`; `season`: whether Tết may still be mentioned; `ids`: the destinations to name (season.js namedOf), else the listed ones. */
export function giftCopy(lang, season, ids = LISTED) {
  const places = inWords(ids, lang);
  const chosen = {
    seo: { title: seasonal.seo.title(season)(lang)(placeIn(ids[0], lang)), description: seasonal.seo.description(season)(lang)(inWords(ids.slice(0, 4), lang)) },
    crumb: seasonal.crumb(season), eyebrow: seasonal.eyebrow(season), h1: seasonal.h1(season), tagline: seasonal.tagline, photoAlt: seasonal.photoAlt(season),
  };
  return resolve({ ...content, ...chosen, faq: { title: faqTitle, items: [whereTo(places), ...FAQ, season ? TET_FAQ : REGULAR_FAQ] } }, lang);
}

/** The line that leads here from the two logistics pages: static pages, so its words hold all year, name no country and never mention Tết. */
export const giftEntry = lang => ({
  title: t('International Express & Personal Parcels', 'Chuyển phát nhanh quốc tế')(lang),
  text: t('For individuals and families: gifts, personal belongings and documents from Vietnam to family abroad.', 'Dành cho cá nhân và gia đình: gửi quà, đồ cá nhân, tài liệu từ Việt Nam cho người thân ở nước ngoài.')(lang),
});
