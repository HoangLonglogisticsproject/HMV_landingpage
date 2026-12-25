// Copy of the Contact page (/contact, /vi/contact): the heading, one lane per business need (and the HMV brand that takes
// it), the HMV Trade Desk card and the general logistics form. The corporate facts are in companyFacts.js. Wording promises
// no response time, no price, no acceptance of any cargo and names no kind of regulated or special goods: the logistics
// inquiry is neutral and compliance-oriented, and what HMV can carry is decided after the assessment.
const pair = (en, vi) => ({ en, vi });
const pick = (value, lang) => {
  if (typeof value === 'object' && value !== null && 'en' in value && 'vi' in value) return value[lang];
  if (Array.isArray(value)) return value.map(v => pick(v, lang));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, lang)]));
  return value;
};

const page = {
  title: pair('Your next trade starts here.', 'Cùng mở ra cơ hội thương mại.'),
  lead: pair(
    'Choose the need that is yours. The HMV team that handles it reviews your request and discusses the next steps with you.',
    'Hãy chọn nhu cầu của bạn. Đội ngũ HMV phụ trách sẽ tiếp nhận yêu cầu và trao đổi về phương án phù hợp.',
  ),
  // One lane per need, in the brands' order. `sourcing` and `fulfillment` lead to the intake of their own: the Trade Desk's
  // sourcing request and the partnership assessment on the brand's page.
  lanes: {
    label: pair('What do you need?', 'Bạn cần gì?'),
    agriculture: { name: pair('Agricultural products', 'Mua nông sản'), brand: 'HMV AgriTrade' },
    logistics: { name: pair('Shipments & customs', 'Vận chuyển & hải quan'), brand: 'HMV Border Trade' },
    sourcing: {
      name: pair('A product to source', 'Tìm nguồn hàng'),
      brand: 'HMV Sourcing',
      title: pair('Send a sourcing request', 'Gửi yêu cầu tìm nguồn hàng'),
      text: pair(
        'For any B2B product outside the agricultural catalogue. HMV Trade Desk asks for the product, its use, the quantity and the destination, then passes your request to HMV Sourcing for review.',
        'Dành cho mọi mặt hàng B2B ngoài danh mục nông sản. HMV Trade Desk hỏi về sản phẩm, mục đích sử dụng, số lượng và nơi đến, rồi chuyển yêu cầu cho HMV Sourcing xem xét.',
      ),
      cta: { desk: true, mode: 'sourcing', label: pair('Describe the product', 'Mô tả sản phẩm cần tìm') },
    },
    fulfillment: {
      name: pair('A fulfillment partnership', 'Hợp tác fulfillment'),
      brand: 'HMV Commerce Network',
      title: pair('Request a partnership assessment', 'Yêu cầu đánh giá hợp tác'),
      text: pair(
        'For fulfillment, dropshipping-service, e-commerce operations and logistics companies. The network is in development; its form takes your company’s aggregated volumes only, never seller names or contact details.',
        'Dành cho doanh nghiệp fulfillment, dịch vụ dropshipping, vận hành thương mại điện tử và logistics. Mạng lưới đang phát triển; biểu mẫu chỉ nhận số liệu tổng của doanh nghiệp, không nhận tên hay thông tin liên hệ của seller.',
      ),
      cta: { to: '/ecosystem/commerce-network#request', label: pair('Open the assessment form', 'Mở biểu mẫu đánh giá') },
    },
  },
  // Replaces the Quick RFQ's own wording on this page (features/inquiries/QuickRfq `copy`).
  rfq: {
    submit: pair('Submit Commercial Inquiry', 'Gửi yêu cầu thương mại'),
    sentTitle: pair('Your inquiry has been received.', 'HMV đã tiếp nhận yêu cầu của bạn.'),
    sentText: pair(
      'Our commercial team will review your requirements and contact you using the information provided.',
      'Đội ngũ thương mại sẽ xem xét nhu cầu và liên hệ với bạn qua thông tin đã cung cấp.',
    ),
  },
  tradeDesk: {
    title: pair('HMV Trade Desk', 'HMV Trade Desk'),
    text: pair(
      'Not sure yet what to specify? HMV Trade Desk asks for the essential details of an agricultural or sourcing request, one at a time.',
      'Chưa rõ cần nêu những gì? HMV Trade Desk lần lượt hỏi các thông tin cần thiết cho yêu cầu mua nông sản hoặc tìm nguồn hàng.',
    ),
    cta: pair('Open HMV Trade Desk', 'Mở HMV Trade Desk'),
  },
  consolidation: pair(
    'Shipping between Vietnam and Cambodia? Request a route assessment instead.',
    'Bạn cần gửi hàng Việt Nam – Campuchia? Hãy gửi yêu cầu đánh giá tuyến.',
  ),
};

// The general logistics form, in the shape of the route assessment's (data/logistics/vnCambodiaConsolidation.js `form`): no origin or
// destination country is assumed.
const form = {
  title: pair('Shipment assessment', 'Đánh giá vận chuyển'),
  lead: pair(
    'Tell us about your shipment, destination and handling requirements. Our team will assess the request and discuss suitable options, subject to applicable regulations and service availability.',
    'Chia sẻ thông tin lô hàng, điểm đến và yêu cầu xử lý. Đội ngũ HMV sẽ đánh giá nhu cầu và trao đổi phương án phù hợp, tùy theo quy định áp dụng và khả năng cung cấp dịch vụ.',
  ),
  groups: { shipment: pair('Shipment requirements', 'Thông tin lô hàng'), contact: pair('Contact information', 'Thông tin liên hệ') },
  labels: {
    origin: pair('Origin / pickup location', 'Điểm xuất phát / nhận hàng'),
    destination: pair('Destination', 'Điểm đến'),
    cargo: pair('Cargo description', 'Mô tả hàng hóa'),
    volume: pair('Estimated weight, volume or CBM', 'Trọng lượng, thể tích hoặc CBM ước tính'),
    frequency: pair('Expected frequency', 'Tần suất dự kiến'),
    notes: pair('Special handling requirements and notes', 'Yêu cầu xử lý đặc biệt và ghi chú'),
    company: pair('Company', 'Công ty'),
    name: pair('Contact person', 'Người liên hệ'),
    email: pair('Business email', 'Email doanh nghiệp'),
    phone: pair('Phone', 'Điện thoại'),
  },
  hints: {
    origin: pair('e.g. Binh Duong, Vietnam', 'VD: Bình Dương, Việt Nam'),
    destination: pair('e.g. Rotterdam, Netherlands', 'VD: Rotterdam, Hà Lan'),
    cargo: pair('Goods, packaging (cartons, pallets, bags)', 'Hàng hóa, quy cách đóng gói (thùng, pallet, bao)'),
    volume: pair('e.g. 4 pallets, 2.5 CBM, 900 kg', 'VD: 4 pallet, 2,5 CBM, 900 kg'),
    frequency: pair('e.g. one-off, weekly, monthly', 'VD: một lần, hằng tuần, hằng tháng'),
  },
  optional: pair('optional', 'không bắt buộc'),
  consent: pair('HMV may process this inquiry and reply to me.', 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.'),
  privacy: pair('Privacy notice', 'Thông báo quyền riêng tư'),
  submit: pair('Request Shipment Assessment', 'Gửi yêu cầu đánh giá vận chuyển'),
  sending: pair('Sending…', 'Đang gửi…'),
  errors: {
    origin: pair('Enter the origin or pickup location.', 'Nhập điểm xuất phát hoặc nhận hàng.'),
    destination: pair('Enter the destination.', 'Nhập điểm đến.'),
    cargo: pair('Describe the cargo.', 'Mô tả hàng hóa.'),
    volume: pair('Enter the weight, volume or CBM.', 'Nhập trọng lượng, thể tích hoặc CBM.'),
    frequency: pair('Shorten this answer.', 'Rút gọn câu trả lời này.'),
    notes: pair('Shorten this answer.', 'Rút gọn câu trả lời này.'),
    'contact.company': pair('Enter your company name.', 'Nhập tên công ty.'),
    'contact.email': pair('Enter a valid business email.', 'Nhập email doanh nghiệp hợp lệ.'),
    'contact.name': pair('Shorten this answer.', 'Rút gọn câu trả lời này.'),
    'contact.phone': pair('Use digits, spaces and + ( ) - only.', 'Chỉ dùng chữ số, khoảng trắng và + ( ) -.'),
    'consent.contact': pair('Confirm that HMV may process your inquiry and reply.', 'Xác nhận HMV có thể xử lý và phản hồi yêu cầu của bạn.'),
  },
  sent: {
    title: pair('Your inquiry has been received.', 'HMV đã tiếp nhận yêu cầu của bạn.'),
    text: pair(
      'Our commercial team will review your requirements and contact you using the information provided. Your reference:',
      'Đội ngũ thương mại sẽ xem xét nhu cầu và liên hệ với bạn qua thông tin đã cung cấp. Mã tham chiếu của bạn:',
    ),
    another: pair('Send another inquiry', 'Gửi yêu cầu khác'),
  },
  failed: {
    text: pair(
      'Your inquiry could not be sent. Your information has been retained. Please try again.',
      'Chưa gửi được yêu cầu. Thông tin bạn nhập vẫn được giữ. Vui lòng thử lại.',
    ),
    retry: pair('Try again', 'Thử lại'),
    email: pair('Prepare an email instead', 'Soạn email thay thế'),
    // The request may be stored: a retry (same key) is safe; no other channel is offered.
    unconfirmed: pair('We could not confirm that your request was recorded. Please try again: sending the same details again does not create a second request.', 'Chưa xác nhận được yêu cầu đã được ghi nhận. Vui lòng thử lại: gửi lại cùng thông tin sẽ không tạo thêm yêu cầu thứ hai.'),
  },
};

export const contactPage = { en: pick(page, 'en'), vi: pick(page, 'vi') };
export const generalLogisticsForm = { en: pick(form, 'en'), vi: pick(form, 'vi') };
