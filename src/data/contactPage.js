// Copy of the Contact page (/contact, /vi/contact): the commercial desk heading, the inquiry types, the HMV Trade Desk
// card and the general logistics form. The corporate facts are in companyFacts.js. Wording promises no response time, no
// price, no acceptance of any cargo and names no kind of regulated or special goods: the logistics inquiry is neutral and
// compliance-oriented, and what HMV can carry is decided after the assessment.
const pair = (en, vi) => ({ en, vi });
const pick = (value, lang) => {
  if (typeof value === 'object' && value !== null && 'en' in value && 'vi' in value) return value[lang];
  if (Array.isArray(value)) return value.map(v => pick(v, lang));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, pick(v, lang)]));
  return value;
};

const page = {
  eyebrow: pair('HMV COMMERCIAL DESK', 'HMV COMMERCIAL DESK'),
  title: pair('Your next trade starts here.', 'Cùng mở ra cơ hội thương mại.'),
  lead: pair(
    'Share your sourcing or shipment requirements. Our commercial team will review your inquiry and discuss the next steps with you.',
    'Chia sẻ nhu cầu thu mua hoặc vận chuyển của bạn. Đội ngũ thương mại HMV sẽ tiếp nhận yêu cầu và trao đổi về phương án phù hợp.',
  ),
  lanes: {
    label: pair('Inquiry type', 'Loại yêu cầu'),
    agriculture: { name: pair('Agricultural Sourcing', 'Thu mua nông sản'), hint: pair('Products, volumes and destination markets', 'Sản phẩm, khối lượng và thị trường đích') },
    logistics: { name: pair('Logistics Solutions', 'Giải pháp Logistics'), hint: pair('Shipments, routes and handling requirements', 'Lô hàng, tuyến vận chuyển và yêu cầu xử lý') },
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
      'Need help defining your agricultural sourcing requirements? HMV Trade Desk guides you through the essential details.',
      'Chưa xác định đầy đủ nhu cầu thu mua nông sản? HMV Trade Desk hỗ trợ bạn xây dựng yêu cầu thương mại.',
    ),
    cta: pair('Open HMV Trade Desk', 'Mở HMV Trade Desk'),
  },
  consolidation: pair(
    'Shipping between Vietnam and Cambodia? Explore our consolidation service.',
    'Bạn có nhu cầu vận chuyển Việt Nam – Campuchia? Tìm hiểu dịch vụ gom hàng của HMV.',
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
    phone: pair('Phone / WhatsApp', 'Điện thoại / WhatsApp'),
  },
  hints: {
    origin: pair('e.g. Binh Duong, Vietnam', 'VD: Bình Dương, Việt Nam'),
    destination: pair('e.g. Rotterdam, Netherlands', 'VD: Rotterdam, Hà Lan'),
    cargo: pair('Goods, packaging (cartons, pallets, bags)', 'Hàng hóa, quy cách đóng gói (thùng, pallet, bao)'),
    volume: pair('e.g. 4 pallets, 2.5 CBM, 900 kg', 'VD: 4 pallet, 2,5 CBM, 900 kg'),
    frequency: pair('e.g. one-off, weekly, monthly', 'VD: một lần, hằng tuần, hằng tháng'),
  },
  optional: pair('optional', 'không bắt buộc'),
  consent: pair('HMV may contact me about this inquiry.', 'Tôi đồng ý để HMV liên hệ về yêu cầu này.'),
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
    'consent.contact': pair('Confirm that HMV may contact you.', 'Xác nhận HMV có thể liên hệ với bạn.'),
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
