// HMV Global Commerce Network (/ecosystem/commerce-network): a B2B cargo and fulfillment network in development. Its only
// customers are the companies that serve online sellers (fulfillment, dropshipping services, e-commerce operations,
// logistics); HMV does not sell to, quote or contact a seller and records aggregated volumes only, never seller data.
// Warehouses, staff and systems belong to the companies that run them. Its intake is its own (POST /api/commerce-cargo):
// numbers and fixed choices, no free text, so no field can carry a seller's name or contact; the server refuses any other key.
import { CTA, item, link, point, t } from './copy.js';

export const COMMERCE_NETWORK = {
  id: 'commerce-network',
  statement: t('B2B cargo and fulfillment partnerships for e-commerce service providers', 'Hợp tác cargo và fulfillment B2B cho doanh nghiệp dịch vụ thương mại điện tử'),
  lead: t(
    'For fulfillment companies, dropshipping service providers, e-commerce operators and logistics partners. HMV is building a B2B network in which each company brings what it does best: sourcing, cargo consolidation, warehousing, pick and pack, or cross-border transport.',
    'Dành cho doanh nghiệp fulfillment, đơn vị dịch vụ dropshipping, doanh nghiệp vận hành thương mại điện tử và đối tác logistics. HMV đang xây dựng một mạng lưới B2B, nơi mỗi doanh nghiệp góp phần việc mình làm tốt nhất: tìm nguồn hàng, gom cargo, kho bãi, pick & pack hay vận chuyển xuyên biên giới.',
  ),
  note: t(
    'In development: the network is not yet in commercial operation. Scope, lanes, volumes and schedule would be agreed with each partner.',
    'Đang phát triển: mạng lưới chưa đi vào khai thác thương mại. Phạm vi, tuyến, sản lượng và lịch chạy sẽ được thống nhất với từng đối tác.',
  ),
  audience: {
    title: t('Who the network is for', 'Mạng lưới dành cho ai'),
    items: [
      point(t('Fulfillment companies', 'Doanh nghiệp fulfillment'), t(
        'Recurring parcel volume across many sellers, part of which could move as consolidated cargo.',
        'Sản lượng bưu kiện lặp lại của nhiều seller, trong đó một phần có thể đi bằng cargo gom lô.',
      )),
      point(t('Dropshipping service providers', 'Đơn vị cung cấp dịch vụ dropshipping'), t(
        'Supplier connections and cross-border lanes behind the service you already sell.',
        'Kết nối nhà cung cấp và tuyến xuyên biên giới phía sau dịch vụ bạn đang cung cấp.',
      )),
      point(t('E-commerce operations companies', 'Doanh nghiệp vận hành thương mại điện tử'), t(
        'A B2B partner for sourcing, cargo and documents while you run the stores.',
        'Một đối tác B2B về nguồn hàng, cargo và chứng từ, còn bạn vận hành gian hàng.',
      )),
      point(t('Logistics and warehouse partners', 'Đối tác logistics và kho'), t(
        'Warehouses, pick-and-pack operators and carriers who want to take part in shared projects.',
        'Đơn vị kho, pick & pack và vận chuyển muốn cùng tham gia dự án.',
      )),
    ],
    note: t(
      'HMV does not sell to, quote or contact individual sellers. If you are a seller, please work through your fulfillment provider.',
      'HMV không bán, không báo giá và không liên hệ seller cá nhân. Nếu bạn là seller, vui lòng làm việc qua doanh nghiệp fulfillment của bạn.',
    ),
  },
  problems: {
    title: t('What partners want to solve', 'Điều các đối tác muốn giải quyết'),
    items: [
      point(t('Repeat orders still travel at parcel cost', 'Đơn hàng lặp lại vẫn đi với chi phí bưu kiện'), t(
        'Flows that repeat are assessed for consolidated cargo on an agreed schedule.',
        'Các dòng hàng lặp lại được đánh giá để chuyển sang cargo gom lô theo lịch thống nhất.',
      )),
      point(t('Sellers ask for products you do not source', 'Seller cần sản phẩm bạn chưa có nguồn'), t(
        'HMV Global Sourcing looks for suppliers for your programme, with your company as the customer.',
        'HMV Global Sourcing tìm nhà cung cấp cho chương trình của bạn, và doanh nghiệp của bạn là khách hàng.',
      )),
      point(t('You need capacity in another market', 'Bạn cần năng lực ở thị trường khác'), t(
        'Participating partners are proposed for each project, with their role and terms stated.',
        'Đối tác tham gia được đề xuất theo từng dự án, nêu rõ vai trò và điều kiện.',
      )),
      point(t('A partner might approach your sellers', 'Đối tác có thể tiếp cận seller của bạn'), t(
        'We work with your company only: aggregated volumes, no seller names, no seller contact.',
        'Chúng tôi chỉ làm việc với doanh nghiệp của bạn: số liệu tổng hợp, không tên seller, không liên hệ seller.',
      )),
    ],
  },
  roles: {
    title: t('Who holds which role', 'Ai giữ vai trò nào'),
    text: t(
      'Warehouses, staff and systems stay with the companies that run them; seller data stays with you.',
      'Kho, nhân sự và hệ thống thuộc về doanh nghiệp vận hành; dữ liệu seller thuộc về bạn.',
    ),
    columns: [
      {
        title: t('Your company', 'Doanh nghiệp của bạn'),
        items: [t('Seller relationships and orders', 'Quan hệ với seller và đơn hàng'), t('Service levels and prices to sellers', 'Mức dịch vụ và giá cho seller'), t('Seller and customer data', 'Dữ liệu seller và khách mua')],
      },
      {
        title: t('HMV Global Commerce Network', 'HMV Global Commerce Network'),
        items: [t('Coordination between the parties', 'Điều phối giữa các bên'), t('Supplier connections and sourcing', 'Kết nối nhà cung cấp và tìm nguồn'), t('Cargo planning and trade documents', 'Kế hoạch cargo và chứng từ thương mại')],
      },
      {
        title: t('Participating partners', 'Các đối tác tham gia'),
        items: [t('Warehousing and inventory', 'Kho bãi và tồn kho'), t('Pick, pack and labelling', 'Soạn hàng, đóng gói và dán nhãn'), t('Line-haul, customs and last mile', 'Vận chuyển chính, hải quan và chặng cuối')],
      },
    ],
  },
  scope: {
    title: t('Planned scope', 'Phạm vi dự kiến'),
    items: [
      item('hmv', t('Supplier connections', 'Kết nối nhà cung cấp'), t(
        'Suppliers found and compared for your programme, through HMV Global Sourcing.',
        'Tìm và so sánh nhà cung cấp cho chương trình của bạn, qua HMV Global Sourcing.',
      )),
      item('hmv', t('Partnership coordination', 'Điều phối hợp tác'), t(
        'One contact for the proposal, the role of each party and the agreed milestones.',
        'Một đầu mối cho đề xuất, vai trò của từng bên và các mốc đã thống nhất.',
      )),
      item('ecosystem', t('Multi-SKU consolidation', 'Gom lô nhiều SKU'), t(
        'Shipments of several of your sellers consolidated into one cargo lot, weekly or monthly as agreed with you.',
        'Hàng của nhiều seller trong tệp của bạn được gom thành một lô cargo, theo tuần hoặc tháng như thống nhất với bạn.',
      )),
      item('ecosystem', t('Export customs & documents', 'Hải quan & chứng từ xuất khẩu'), t(
        'Export documents prepared for each consolidated lot; the declarations are lodged by the party licensed to do so.',
        'Chứng từ xuất khẩu được chuẩn bị cho từng lô gom; việc khai báo do đơn vị có chức năng thực hiện.',
      )),
      item('partner', t('Warehousing, inventory, pick & pack', 'Kho, tồn kho, pick & pack'), t(
        'Performed by independent warehouse and fulfillment companies, in the facilities they run.',
        'Do doanh nghiệp kho và fulfillment độc lập thực hiện, tại cơ sở họ vận hành.',
      )),
      item('partner', t('International LCL legs', 'Chặng quốc tế LCL'), t(
        'Less-than-container-load cargo on the agreed lanes, carried by shipping lines or airlines.',
        'Cargo hàng lẻ LCL trên các tuyến đã thống nhất, do hãng tàu hoặc hãng hàng không vận chuyển.',
      )),
    ],
  },
  process: {
    title: t('How a partnership would start', 'Một hợp tác sẽ bắt đầu thế nào'),
    steps: [
      point(t('Share your totals', 'Chia sẻ số liệu tổng'), t('SKUs, volume, frequency and lanes. No seller data.', 'SKU, sản lượng, tần suất và tuyến. Không gồm dữ liệu seller.')),
      point(t('Assessment', 'Đánh giá'), t('HMV looks for the recurring flows that suit consolidated cargo.', 'HMV tìm các dòng hàng lặp lại phù hợp với cargo gom lô.')),
      point(t('Roles and proposal', 'Vai trò và đề xuất'), t('Who performs what, on which terms, is written down.', 'Ai làm việc gì, theo điều kiện nào, được ghi rõ.')),
      point(t('Trial lane', 'Chạy thử một tuyến'), t('A first lane on a limited volume, if both sides agree.', 'Tuyến đầu tiên với sản lượng giới hạn, nếu hai bên đồng ý.')),
      point(t('Review', 'Đánh giá lại'), t('Results are reviewed together before anything is extended.', 'Hai bên cùng xem kết quả trước khi mở rộng.')),
    ],
  },
  why: {
    title: t('Why build it with HMV', 'Vì sao xây dựng cùng HMV'),
    items: [
      point(t('Your sellers stay yours', 'Seller vẫn là của bạn'), t(
        'The partnership is with your company. HMV keeps no list of your sellers and no personal data of theirs.',
        'Hợp tác là giữa HMV và doanh nghiệp của bạn. HMV không lưu danh sách seller hay thông tin cá nhân của họ.',
      )),
      { ...point(t('Sourcing and customs behind it', 'Có tìm nguồn và hải quan phía sau'), t(
        'Supplier search comes from HMV Global Sourcing, customs coordination and cross-border transport from HMV Global Logistics.',
        'Tìm nhà cung cấp từ HMV Global Sourcing, điều phối hải quan và vận chuyển xuyên biên giới từ HMV Global Logistics.',
      )), link: link('/ecosystem', t('How the brands work together', 'Các thương hiệu phối hợp thế nào')) },
      point(t('Early partners shape it', 'Đối tác sớm cùng định hình'), t(
        'Lanes, schedules and service levels are not fixed yet: first partners take part in setting them.',
        'Tuyến, lịch chạy và mức dịch vụ chưa cố định: các đối tác đầu tiên cùng tham gia xây dựng.',
      )),
    ],
  },
  // The network's intake: aggregated volumes and choices, no free text.
  form: {
    title: t('Request a partnership assessment', 'Yêu cầu đánh giá hợp tác'),
    lead: t(
      'For companies that ship for online sellers. HMV’s business development team reviews your aggregated volumes and replies; the request confirms no service while the network is in development. The form takes your company’s totals and your own contact only: no seller names or contact details.',
      'Dành cho doanh nghiệp gửi hàng cho người bán trực tuyến. Đội phát triển kinh doanh của HMV xem xét sản lượng tổng hợp của bạn và phản hồi; yêu cầu này chưa xác nhận dịch vụ khi mạng lưới còn đang phát triển. Biểu mẫu chỉ nhận số liệu tổng của doanh nghiệp và thông tin liên hệ của chính bạn: không nhận tên hay thông tin liên hệ của seller.',
    ),
    groups: { shipment: t('Aggregated volumes', 'Sản lượng tổng hợp'), contact: t('Your company’s contact', 'Liên hệ của doanh nghiệp bạn') },
    labels: {
      skus: t('Number of SKUs', 'Số lượng SKU'),
      monthlyKg: t('Kilograms per month', 'Số kg mỗi tháng'),
      monthlyCbm: t('CBM per month', 'Số CBM mỗi tháng'),
      frequency: t('Shipping frequency', 'Tần suất gửi hàng'),
      origin: t('Origin', 'Nơi đi'),
      destination: t('Main destination', 'Điểm đến chính'),
      company: t('Company', 'Công ty'),
      name: t('Contact name', 'Người liên hệ'),
      email: t('Business email', 'Email doanh nghiệp'),
      phone: t('Phone', 'Điện thoại'),
    },
    // No example figure: the pages state none (a figure is a claim).
    hints: { skus: t('Digits only', 'Chỉ nhập chữ số'), monthlyKg: t('Digits only', 'Chỉ nhập chữ số'), monthlyCbm: t('Digits only', 'Chỉ nhập chữ số') },
    choose: t('Select', 'Chọn'),
    optional: t('optional', 'không bắt buộc'),
    consent: t('HMV may process this request and reply to me.', 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.'),
    privacy: t('Privacy notice', 'Thông báo quyền riêng tư'),
    submit: t('Request assessment', 'Gửi yêu cầu đánh giá'),
    sending: t('Sending…', 'Đang gửi…'),
    errors: {
      skus: t('Enter the number of SKUs, in digits.', 'Nhập số lượng SKU bằng chữ số.'),
      monthlyKg: t('Enter the kilograms per month, in digits.', 'Nhập số kg mỗi tháng bằng chữ số.'),
      monthlyCbm: t('Enter the CBM per month in digits, or leave it empty.', 'Nhập số CBM mỗi tháng bằng chữ số, hoặc để trống.'),
      frequency: t('Select a frequency.', 'Chọn tần suất.'),
      origin: t('Select the origin.', 'Chọn nơi đi.'),
      destination: t('Select the main destination.', 'Chọn điểm đến chính.'),
      'contact.company': t('Enter your company name.', 'Nhập tên công ty.'),
      'contact.email': t('Enter a valid business email.', 'Nhập email doanh nghiệp hợp lệ.'),
      'contact.name': t('Shorten this answer.', 'Rút gọn câu trả lời này.'),
      'contact.phone': t('Use digits, spaces and + ( ) - only.', 'Chỉ dùng chữ số, khoảng trắng và + ( ) -.'),
      'consent.contact': t('Confirm that HMV may process your inquiry and reply.', 'Xác nhận HMV có thể xử lý và phản hồi yêu cầu của bạn.'),
    },
    sent: {
      title: t('Request sent to HMV', 'Đã gửi yêu cầu đến HMV'),
      text: t('HMV’s business development team reviews your volumes, then follows up. Your reference:', 'Đội phát triển kinh doanh của HMV sẽ xem xét sản lượng, sau đó liên hệ lại. Mã tham chiếu của bạn:'),
      another: t('Send another request', 'Gửi yêu cầu khác'),
    },
    failed: {
      text: t('The request could not be sent. Your answers are kept.', 'Chưa gửi được yêu cầu. Thông tin bạn nhập vẫn được giữ.'),
      retry: t('Try again', 'Thử lại'),
      unconfirmed: t('We could not confirm that your request was recorded. Please try again: sending the same details again does not create a second request.', 'Chưa xác nhận được yêu cầu đã được ghi nhận. Vui lòng thử lại: gửi lại cùng thông tin sẽ không tạo thêm yêu cầu thứ hai.'),
    },
  },
  // Partners with no volumes to assess (a warehouse, a carrier) write to HMV instead of filling the form.
  partnerContact: {
    text: t('A warehouse, pick-and-pack or transport company that wants to take part?', 'Bạn là đơn vị kho, pick & pack hoặc vận chuyển muốn tham gia?'),
    link: link('/contact', t('Contact HMV', 'Liên hệ HMV')),
  },
  cta: CTA.commerce,
};
