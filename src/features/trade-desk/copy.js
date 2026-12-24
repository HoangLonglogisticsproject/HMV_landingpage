// HMV Trade Desk wording. Each entry pairs its English and Vietnamese text, t(en, vi); a plain string is the same in
// both languages. HMV speaks as an experienced seller: three questions, then the route; no technical questionnaire,
// no promises of price, availability or delivery.
const t = (en, vi) => ({ en, vi });
const isPair = v => Object.keys(v).length === 2 && 'en' in v && 'vi' in v;

const COPY = {
  deskName: 'HMV Trade Desk',
  description: t('B2B Supply & Sourcing Desk', 'Trợ lý giao thương & tìm nguồn hàng'),
  close: t('Close', 'Đóng'),
  language: t('Language', 'Ngôn ngữ'),
  conversation: t('Conversation with HMV', 'Trao đổi với HMV'),
  you: t('You', 'Bạn'),
  askProduct: t('What product are you looking for?', 'Anh/chị đang tìm sản phẩm nào?'),
  productInput: t('Product', 'Sản phẩm'),
  productPlaceholder: t('e.g. dried cassava chips', 'VD: sắn lát khô'),
  // A sourcing request for a product outside the catalogue: described by the buyer, reviewed by hand, never promised.
  notListed: t('My product is not in this list', 'Sản phẩm của tôi không có trong danh sách'),
  sendAsSourcing: t('Send it as a sourcing request', 'Gửi thành yêu cầu tìm nguồn hàng'),
  askSourcing: t(
    'Describe the product you need and choose its product group. HMV reviews every sourcing request before any proposal: it is not a confirmation of supply, price or availability.',
    'Anh/chị mô tả sản phẩm cần tìm và chọn nhóm hàng. HMV xem xét từng yêu cầu tìm nguồn trước khi đưa ra đề xuất: đây chưa phải xác nhận về nguồn hàng, giá hay khả năng cung ứng.',
  ),
  sourcingDescription: t('Product description', 'Mô tả sản phẩm'),
  sourcingPlaceholder: t('e.g. green coffee beans, Robusta, grade 1', 'VD: cà phê nhân xanh Robusta loại 1'),
  sourcingCategory: t('Product group', 'Nhóm hàng'),
  chooseCategory: t('Choose a product group', 'Chọn nhóm hàng'),
  continue: t('Continue', 'Tiếp tục'),
  askVolumeSourcing: t('What volume do you expect? You can skip this if it is not known yet.', 'Sản lượng dự kiến là bao nhiêu? Có thể bỏ qua nếu chưa xác định.'),
  skipVolume: t('Not known yet', 'Chưa xác định'),
  sourcingReview: t(
    "Thank you. HMV's commercial team will review whether this product can be sourced. Nothing is confirmed until HMV makes a proposal.",
    'Cảm ơn anh/chị. Bộ phận thương mại HMV sẽ xem xét khả năng tìm nguồn cho sản phẩm này. Chưa có cam kết nào cho đến khi HMV đưa ra đề xuất.',
  ),
  productChoices: t('HMV products', 'Sản phẩm HMV'),
  productUnclear: t(
    'Which HMV product is closest to your requirement?',
    'Sản phẩm nào của HMV gần nhất với nhu cầu của anh/chị?',
  ),
  // HMV is the one commercial point of contact: a question about who supplies the product, or for a supplier's contact or
  // location, is answered like this (rules.js asksForSupplier); a request for traceability or compliance documents is
  // answered with how HMV provides them (asksForTraceability). Nothing names or locates anyone.
  supplierContact: t(
    'HMV Global coordinates sourcing and commercial communication through our supply network. Please share your requirements, and our team will assist with the relevant product information and supply arrangements.',
    'HMV Global điều phối nguồn hàng và trao đổi thương mại thông qua mạng lưới cung ứng của chúng tôi. Anh/chị vui lòng chia sẻ nhu cầu, đội ngũ HMV sẽ hỗ trợ thông tin sản phẩm và phương án cung ứng phù hợp.',
  ),
  traceability: t(
    'The HMV commercial team provides traceability and compliance documentation through the quotation process. Please share your requirements, and the team will confirm what applies to your order.',
    'Đội ngũ thương mại của HMV cung cấp tài liệu truy xuất nguồn gốc và tuân thủ trong quy trình báo giá. Anh/chị vui lòng chia sẻ nhu cầu, đội ngũ sẽ xác nhận những gì áp dụng cho đơn hàng của anh/chị.',
  ),
  askDestination: t('Where would you like the goods delivered?', 'Anh/chị cần giao hàng đến đâu?'),
  destinationInput: t('Delivery destination', 'Nơi giao hàng'),
  destinationPlaceholder: t('City, country or port', 'Thành phố, quốc gia hoặc cảng'),
  askVolume: t('What volume are you planning to purchase?', 'Anh/chị dự kiến mua với sản lượng bao nhiêu?'),
  // The volume question of each buyer segment of the golden passion fruit pages.
  askVolumeFor: {
    export: t('What quantity of golden passion fruit are you planning to import?', 'Anh/chị dự kiến nhập khẩu bao nhiêu chanh dây vàng?'),
    foodservice: t('What quantity of golden passion fruit does your hospitality or beverage business require?', 'Doanh nghiệp khách sạn, nhà hàng hoặc đồ uống của anh/chị cần bao nhiêu chanh dây vàng?'),
    retail: t('What quantity of golden passion fruit are you planning to distribute?', 'Anh/chị dự kiến phân phối bao nhiêu chanh dây vàng?'),
  },
  volumeInput: t('Expected volume', 'Sản lượng dự kiến'),
  volumePlaceholder: t('e.g. 2,000', 'VD: 2.000'),
  unit: t('Unit', 'Đơn vị'),
  answer: t('Send', 'Gửi'),
  exploring: t("I'm still exploring", 'Tôi đang tìm hiểu'),
  ready: [
    t(
      'Thank you. I have enough information to open a commercial inquiry for this requirement.',
      'Cảm ơn anh/chị. HMV đã có đủ thông tin cơ bản để mở yêu cầu thương mại cho nhu cầu này.',
    ),
    t(
      'HMV can now review the supply requirement and continue directly with our Sales team for quotation.',
      'Bộ phận Sales có thể tiếp tục đánh giá khả năng cung ứng và chuẩn bị báo giá.',
    ),
  ],
  requestQuotation: t('Request Quotation', 'Yêu cầu báo giá'),
  discovery: t(
    'No problem. HMV Customer Service can help clarify your requirement and connect you with the appropriate commercial team.',
    'Không vấn đề. Customer Service HMV có thể hỗ trợ anh/chị làm rõ nhu cầu trước khi chuyển sang bước thương mại phù hợp.',
  ),
  discuss: t('Discuss with HMV', 'Trao đổi với HMV'),
  requirement: t('Your requirement', 'Thông tin yêu cầu'),
  product: t('Product', 'Sản phẩm'),
  destination: t('Destination', 'Điểm đến'),
  volume: t('Volume', 'Sản lượng'),
  notYet: t('Not specified yet', 'Chưa xác định'),
  edit: t('Edit', 'Sửa'),
  route: {
    rfq: { status: t('Ready for quotation', 'Sẵn sàng chuyển báo giá'), next: t('Next: HMV Sales', 'Tiếp theo: HMV Sales') },
    discovery: {
      status: t('Exploring requirement', 'Đang làm rõ nhu cầu'),
      next: t('Next: HMV Customer Service', 'Tiếp theo: Customer Service HMV'),
    },
  },
  contactTitle: {
    rfq: t('Request a quotation', 'Yêu cầu báo giá'),
    discovery: t('Talk to HMV Customer Service', 'Trao đổi với Customer Service HMV'),
  },
  company: t('Company', 'Công ty'),
  email: t('Business email', 'Email doanh nghiệp'),
  name: t('Contact name', 'Người liên hệ'),
  phone: t('Phone', 'Điện thoại'),
  required: t('required', 'bắt buộc'),
  optional: t('optional', 'không bắt buộc'),
  consent: t('HMV may process this inquiry and reply to me.', 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.'),
  privacy: t('Privacy notice', 'Thông báo quyền riêng tư'),
  submit: t('Send Request', 'Gửi yêu cầu'),
  sending: t('Sending…', 'Đang gửi…'),
  errors: {
    'contact.company': t('Enter your company name.', 'Nhập tên công ty.'),
    'contact.email': t('Enter a valid business email.', 'Nhập email doanh nghiệp hợp lệ.'),
    'contact.phone': t('Use digits, spaces and + ( ) - only.', 'Chỉ dùng chữ số, khoảng trắng và + ( ) -.'),
    'consent.contact': t('Confirm that HMV may process your inquiry and reply.', 'Xác nhận HMV có thể xử lý và phản hồi yêu cầu của bạn.'),
    'sourcing.description': t('Describe the product in 3 to 300 characters.', 'Mô tả sản phẩm từ 3 đến 300 ký tự.'),
    'sourcing.category': t('Choose a product group.', 'Chọn nhóm hàng.'),
    'contact.name': t('Use up to 100 characters.', 'Tối đa 100 ký tự.'),
    volume: t('Enter a number, for example 2 or 5000.', 'Nhập một số, ví dụ 2 hoặc 5000.'),
  },
  failed: t(
    'The request could not be sent. Your answers are kept here: try again, or prepare an email instead.',
    'Chưa gửi được yêu cầu. Thông tin của anh/chị vẫn được giữ tại đây: hãy thử lại, hoặc soạn email thay thế.',
  ),
  // Without a commercial mailbox configured (inquiries/inquiry.js hasEmailDraft) there is no email to offer.
  failedRetry: t(
    'Your inquiry could not be sent. Your information has been retained. Please try again.',
    'Chưa gửi được yêu cầu. Thông tin anh/chị nhập vẫn được giữ. Vui lòng thử lại.',
  ),
  // The server could not confirm the request was stored (it may be): retrying with the same details is safe, another
  // channel could make a second lead, so none is offered.
  unconfirmed: t(
    'We could not confirm that your request was recorded. Please try again: sending the same details again does not create a second request.',
    'Chưa xác nhận được yêu cầu đã được ghi nhận. Vui lòng thử lại: gửi lại cùng thông tin sẽ không tạo thêm yêu cầu thứ hai.',
  ),
  retry: t('Try again', 'Thử lại'),
  mailto: t('Prepare an email instead', 'Soạn email thay thế'),
  sentTitle: {
    rfq: t('Commercial inquiry received', 'Đã nhận yêu cầu thương mại'),
    discovery: t('Inquiry received', 'Đã nhận yêu cầu'),
  },
  sentText: {
    rfq: t(
      'HMV Sales will review your requirement and continue the quotation process with you.',
      'HMV Sales sẽ xem xét nhu cầu và tiếp tục quy trình báo giá với anh/chị.',
    ),
    discovery: t(
      'HMV Customer Service will continue the conversation and help clarify the requirement.',
      'Customer Service HMV sẽ tiếp tục trao đổi và hỗ trợ anh/chị làm rõ nhu cầu.',
    ),
  },
  sourcingSent: t(
    "HMV's commercial team reviews whether this product can be sourced and contacts you. This is not a confirmation of supply, price or availability.",
    'Bộ phận thương mại HMV xem xét khả năng tìm nguồn cho sản phẩm này và liên hệ với anh/chị. Đây chưa phải xác nhận về nguồn hàng, giá hay khả năng cung ứng.',
  ),
  reference: t('Reference', 'Mã tham chiếu'),
  process: t('The commercial process', 'Quy trình thương mại'),
  // The expected process, not a status: only the first stage has happened.
  timeline: [
    t('Request received', 'Đã nhận yêu cầu'),
    t('Quotation', 'Báo giá'),
    t('Commercial discussion', 'Trao đổi thương mại'),
    t('Sales contract', 'Hợp đồng mua bán'),
    t('Supply execution', 'Thực hiện cung ứng'),
  ],
  followUp: t(
    'Want to add something? Optional, quote your reference:',
    'Muốn bổ sung thông tin? Không bắt buộc, vui lòng nêu mã tham chiếu:',
  ),
  channels: {
    whatsapp: t('Message HMV on WhatsApp', 'Nhắn HMV qua WhatsApp'),
    zalo: t('Message HMV on Zalo', 'Nhắn HMV qua Zalo'),
    email: t('Email HMV', 'Gửi email cho HMV'),
  },
  done: t('Close', 'Đóng'),
  newInquiry: t('Start a new inquiry', 'Tạo yêu cầu mới'),
};

/** One language's copy: the same shape as COPY, each pair replaced by its text in `lang`. */
const resolve = (value, lang) => {
  if (Array.isArray(value)) return value.map(v => resolve(v, lang));
  if (value && typeof value === 'object') {
    return isPair(value) ? value[lang] : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, resolve(v, lang)]));
  }
  return value;
};

export const deskCopy = { en: resolve(COPY, 'en'), vi: resolve(COPY, 'vi') };
