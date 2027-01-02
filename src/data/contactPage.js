// Copy of the Contact page (/contact, /vi/contact): the heading, the inquiry form (one service per HMV brand) and what surrounds
// it. The corporate facts are in companyFacts.js; the consent sentences are features/inquiries/consentText.js's. Wording promises
// no response time, no price, no acceptance of any cargo and names no kind of regulated or special goods: what HMV can supply
// or carry is decided after the request is reviewed.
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
    'Choose the service you need. The HMV team that handles it reviews your request and discusses the next steps with you.',
    'Hãy chọn dịch vụ bạn cần. Đội ngũ HMV phụ trách sẽ tiếp nhận yêu cầu và trao đổi về phương án phù hợp.',
  ),
  points: [
    { title: pair('Read by the right team', 'Đúng đội ngũ phụ trách'), text: pair('Your request goes to the HMV team of the service you choose.', 'Yêu cầu được chuyển đến đội ngũ HMV của dịch vụ bạn chọn.') },
    { title: pair('A reply where you prefer', 'Phản hồi qua kênh bạn chọn'), text: pair('By email, or on the messaging app you agree to.', 'Qua email, hoặc ứng dụng nhắn tin mà bạn đồng ý.') },
    { title: pair('One point of contact', 'Một đầu mối liên hệ'), text: pair('You work with HMV; we coordinate with suppliers and carriers.', 'Bạn làm việc với HMV; HMV phối hợp với nhà cung cấp và đơn vị vận chuyển.') },
  ],
  // Needs the form does not take, by id (next/otherNeeds.ts): each has its own page and its own request.
  others: {
    title: pair('Something else?', 'Bạn có nhu cầu khác?'),
    gift: pair('Individuals: send a gift parcel from Vietnam', 'Cá nhân: gửi quà từ Việt Nam ra nước ngoài'),
    parcels: pair('Individuals: send a parcel from or to Vietnam', 'Cá nhân: gửi kiện từ Việt Nam đi, hoặc về Việt Nam'),
    status: pair('Ask about a parcel you handed to HMV', 'Hỏi tình trạng kiện đã giao cho HMV'),
    importBuyer: pair('Buyers in Vietnam: U.S. corn and soybeans', 'Bên mua tại Việt Nam: ngô, đậu nành Hoa Kỳ'),
    importSupplier: pair('U.S. suppliers: introduce your corn or soybeans', 'Nhà cung cấp Hoa Kỳ: giới thiệu ngô, đậu nành'),
  },
  tradeDesk: {
    title: pair('HMV Trade Desk', 'HMV Trade Desk'),
    text: pair(
      'Not sure yet what to specify? HMV Trade Desk asks for the essential details of an agricultural or sourcing request, one at a time.',
      'Chưa rõ cần nêu những gì? HMV Trade Desk lần lượt hỏi các thông tin cần thiết cho yêu cầu mua nông sản hoặc tìm nguồn hàng.',
    ),
    cta: pair('Open HMV Trade Desk', 'Mở HMV Trade Desk'),
  },
  form: {
    title: pair('Request a quote', 'Yêu cầu báo giá'),
    lead: pair('Choose a service and tell us the essentials.', 'Chọn dịch vụ và cho HMV biết các thông tin chính.'),
    servicesLabel: pair('Our services', 'Dịch vụ của chúng tôi'),
    // By service (contactServices.js). `note`: what the buyer should know before answering; `title` and `submit` in place of the
    // form's own where no quotation is asked for.
    services: {
      agriculture: { text: pair('Agricultural products & raw materials', 'Nông sản & nguyên liệu') },
      logistics: {
        text: pair('International freight, customs, transit & Vietnam–Cambodia trade', 'Vận tải quốc tế, hải quan, quá cảnh & thương mại Việt Nam – Campuchia'),
        link: {
          to: '/logistics/vietnam-cambodia-consolidation#route-assessment',
          label: pair('Less than a truckload between Vietnam and Cambodia (road LTL)? Request a route assessment instead.', 'Hàng lẻ ghép xe giữa Việt Nam và Campuchia (LTL đường bộ)? Hãy gửi yêu cầu đánh giá tuyến.'),
        },
      },
      sourcing: { text: pair('B2B products outside the agricultural catalogue', 'Hàng hóa B2B ngoài danh mục nông sản') },
      fulfillment: {
        text: pair('B2B cargo & fulfillment partnership', 'Hợp tác cargo B2B & fulfillment'),
        title: pair('Partnership assessment', 'Đánh giá hợp tác'),
        submit: pair('Request an assessment', 'Gửi yêu cầu đánh giá'),
        note: pair(
          'For fulfillment and e-commerce operators. The network is in development. Totals of your company only: never seller names or contact details.',
          'Dành cho doanh nghiệp fulfillment và vận hành thương mại điện tử. Mạng lưới đang phát triển. Chỉ nhập số liệu tổng của doanh nghiệp: không nhập tên hay thông tin liên hệ của seller.',
        ),
      },
    },
    requirements: pair('Your requirements', 'Nhu cầu của bạn'),
    contact: pair('Your contact', 'Thông tin liên hệ của bạn'),
    choose: pair('Select', 'Chọn'),
    optional: pair('optional', 'không bắt buộc'),
    fromPage: pair('from the page you viewed', 'từ trang bạn vừa xem'),
    unit: pair('Unit', 'Đơn vị'),
    // The unit of the amount typed is not offered for the service or the product now chosen.
    quantityAgain: pair('You entered {quantity}, a unit not used for this selection. Please enter the quantity again.', 'Bạn đã nhập {quantity}, đơn vị này không dùng cho lựa chọn hiện tại. Vui lòng nhập lại số lượng.'),
    // By question (contactServices.js); the errors below by the same names.
    labels: {
      product: pair('Product', 'Sản phẩm'),
      destination: pair('Destination', 'Điểm đến'),
      quantity: pair('Estimated quantity', 'Số lượng dự kiến'),
      notes: pair('Tell us more about your needs', 'Mô tả thêm nhu cầu của bạn'),
      need: pair('What do you need a quote for?', 'Bạn cần báo giá dịch vụ nào?'),
      market: pair('Market', 'Thị trường'),
      origin: pair('Pickup location', 'Điểm nhận hàng'),
      cargo: pair('Cargo description', 'Mô tả hàng hóa'),
      load: pair('Estimated weight, volume or CBM', 'Trọng lượng, thể tích hoặc CBM ước tính'),
      category: pair('Product group', 'Nhóm sản phẩm'),
      description: pair('What are you looking for?', 'Bạn đang tìm sản phẩm gì?'),
      skus: pair('Number of SKUs', 'Số lượng SKU'),
      monthlyKg: pair('Kilograms per month', 'Số kg mỗi tháng'),
      cargoOrigin: pair('Origin', 'Nơi đi'),
      cargoDestination: pair('Main destination', 'Điểm đến chính'),
      frequency: pair('Shipping frequency', 'Tần suất gửi hàng'),
      company: pair('Company', 'Công ty'),
      email: pair('Work email', 'Email công việc'),
      phone: pair('Phone number', 'Số điện thoại'),
    },
    hints: {
      destination: pair('e.g. Busan, Korea', 'VD: Busan, Hàn Quốc'),
      quantity: pair('e.g. 500', 'VD: 500'),
      notes: pair('Specification, packaging, schedule…', 'Quy cách, đóng gói, thời gian…'),
      origin: pair('e.g. Binh Duong', 'VD: Bình Dương'),
      cargo: pair('Goods, packaging, customs needs, timing', 'Hàng hóa, đóng gói, nhu cầu hải quan, thời gian'),
      load: pair('e.g. 4 pallets, 2.5 CBM, 900 kg', 'VD: 4 pallet, 2,5 CBM, 900 kg'),
      description: pair('Product, use, specification', 'Sản phẩm, mục đích sử dụng, quy cách'),
      skus: pair('Digits only', 'Chỉ nhập chữ số'),
      monthlyKg: pair('Digits only', 'Chỉ nhập chữ số'),
      account: pair('ID, or +84 912 345 678', 'ID, hoặc +84 912 345 678'),
    },
    errors: {
      product: pair('Choose a product.', 'Chọn sản phẩm.'),
      destination: pair('Enter the destination.', 'Nhập điểm đến.'),
      quantity: pair('Enter a number, for example 500.', 'Nhập một số, ví dụ 500.'),
      notes: pair('Shorten this answer.', 'Rút gọn câu trả lời này.'),
      need: pair('Choose the service you need.', 'Chọn dịch vụ cần báo giá.'),
      market: pair('Choose a market.', 'Chọn thị trường.'),
      origin: pair('Enter the pickup location.', 'Nhập điểm nhận hàng.'),
      cargo: pair('Describe the cargo.', 'Mô tả hàng hóa.'),
      load: pair('Enter the weight, volume or CBM.', 'Nhập trọng lượng, thể tích hoặc CBM.'),
      category: pair('Choose a product group.', 'Chọn nhóm sản phẩm.'),
      description: pair('Describe the product.', 'Mô tả sản phẩm.'),
      skus: pair('Enter the number of SKUs, in digits.', 'Nhập số lượng SKU bằng chữ số.'),
      monthlyKg: pair('Enter the kilograms per month, in digits.', 'Nhập số kg mỗi tháng bằng chữ số.'),
      cargoOrigin: pair('Select the origin.', 'Chọn nơi đi.'),
      cargoDestination: pair('Select the main destination.', 'Chọn điểm đến chính.'),
      frequency: pair('Select a frequency.', 'Chọn tần suất.'),
      company: pair('Use at least 2 characters, or leave it empty.', 'Nhập ít nhất 2 ký tự, hoặc để trống.'),
      email: pair('Enter a valid business email.', 'Nhập email doanh nghiệp hợp lệ.'),
      phone: pair('This number does not look complete. Check the country and the digits.', 'Số điện thoại có vẻ chưa đúng. Vui lòng kiểm tra quốc gia và các chữ số.'),
      consent: pair('Confirm that HMV may process your inquiry and reply.', 'Xác nhận HMV có thể xử lý và phản hồi yêu cầu của bạn.'),
    },
    channelLead: pair('Choose your preferred channel.', 'Chọn kênh thuận tiện nhất cho bạn.'),
    // Where each app is mostly used, as an aid to choosing.
    channels: {
      whatsapp: pair('Global', 'Toàn cầu'),
      wechat: pair('China', 'Trung Quốc'),
      zalo: pair('Vietnam', 'Việt Nam'),
      telegram: pair('Global', 'Toàn cầu'),
      line: pair('Japan', 'Nhật Bản'),
      kakaotalk: pair('Korea', 'Hàn Quốc'),
      email: pair('For documents', 'Gửi tài liệu'),
    },
    privacy: pair('Privacy notice', 'Thông báo quyền riêng tư'),
    submit: pair('Send inquiry', 'Gửi yêu cầu'),
    sending: pair('Sending…', 'Đang gửi…'),
    retry: pair('Try again', 'Thử lại'),
    failed: pair(
      'Your inquiry could not be sent. Your information has been retained. Please try again.',
      'Chưa gửi được yêu cầu. Thông tin bạn nhập vẫn được giữ. Vui lòng thử lại.',
    ),
    // Only after a definite failure, and only with a commercial mailbox configured (inquiries/inquiry.js).
    email: pair('Prepare an email instead', 'Soạn email thay thế'),
    // The request may be stored: a retry (same key) is safe; no other channel is offered.
    unconfirmed: pair('We could not confirm that your request was recorded. Please try again: sending the same details again does not create a second request.', 'Chưa xác nhận được yêu cầu đã được ghi nhận. Vui lòng thử lại: gửi lại cùng thông tin sẽ không tạo thêm yêu cầu thứ hai.'),
    // The answers are no longer those of the request that may be stored.
    changed: pair('An earlier request may already have been recorded, and the details have changed since. Sending now makes a new request.', 'Yêu cầu gửi trước đó có thể đã được ghi nhận, và thông tin đã thay đổi. Nếu gửi bây giờ, đây sẽ là một yêu cầu mới.'),
    restore: pair('Restore the details sent', 'Khôi phục thông tin đã gửi'),
    sent: {
      title: pair('Your inquiry has been received.', 'HMV đã tiếp nhận yêu cầu của bạn.'),
      text: pair(
        'Our team will review your requirements and contact you using the information provided.',
        'Đội ngũ HMV sẽ xem xét nhu cầu và liên hệ với bạn qua thông tin đã cung cấp.',
      ),
      reference: pair('Reference', 'Mã tham chiếu'),
      another: pair('Send another inquiry', 'Gửi yêu cầu khác'),
    },
  },
};

export const contactPage = { en: pick(page, 'en'), vi: pick(page, 'vi') };
