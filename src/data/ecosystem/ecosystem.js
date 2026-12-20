// The copy of the brand architecture's pages (the ecosystem, the business lines, Commerce Cargo, the corridors), merged by id
// with architecture.js (names, URLs, which line works on which corridor).
//
// `delivery` of a scope item: 'hmv' when HMV does it, 'partner' when it runs through HMV's partner network, which the
// page says and never presents as HMV's own. The copy names no partner, fleet or warehouse, states no figure (claims come
// from the claim registry) and no tariff rate: duties and requirements are checked per HS code when quoting.
import { resolve } from '@/data/localized.js';
import { architecture } from './architecture.js';

const t = (en, vi) => lang => ({ en, vi })[lang];
const item = (delivery, title, text) => ({ delivery, title, text });
const link = (to, label) => ({ to, label });

const LINES = [
  {
    id: 'agri-trade',
    summary: t(
      'Agricultural products from Vietnam and Cambodia for international buyers, and U.S. agricultural requests for manufacturers in Vietnam.',
      'Nông sản Việt Nam và Campuchia cho người mua quốc tế, và các yêu cầu nông sản Hoa Kỳ cho nhà sản xuất tại Việt Nam.',
    ),
    lead: t(
      'B2B trade of agricultural products, sourced against the buyer’s specification: Vietnamese and Cambodian produce for importers and distributors abroad, and U.S. food-grade ingredients for food manufacturers in Vietnam, reviewed request by request.',
      'Giao thương B2B nông sản, tìm nguồn theo quy cách của người mua: nông sản Việt Nam và Campuchia cho nhà nhập khẩu, nhà phân phối nước ngoài, và nguyên liệu thực phẩm Hoa Kỳ cho nhà máy thực phẩm tại Việt Nam, xem xét theo từng yêu cầu.',
    ),
    scope: [
      item('hmv', t('Vietnam & Cambodia agricultural sourcing', 'Tìm nguồn nông sản Việt Nam & Campuchia'), t(
        'Fresh fruit, spices, dry goods and processing raw materials, sourced against the buyer’s specification.',
        'Trái cây tươi, gia vị, hàng khô và nguyên liệu chế biến, tìm nguồn theo quy cách của người mua.',
      )),
      item('hmv', t('Specifications agreed with the buyer', 'Quy cách thống nhất với người mua'), t(
        'Grades, testing and lot documents are agreed for each inquiry and tied to the actual product and lot.',
        'Phân hạng, kiểm nghiệm và hồ sơ lô hàng được thống nhất theo từng yêu cầu, gắn với sản phẩm và lô hàng thực tế.',
      )),
      item('hmv', t('U.S. agricultural requests for Vietnam', 'Yêu cầu nông sản Hoa Kỳ cho Việt Nam'), t(
        'Non-GMO food-grade soybeans and corn, nuts and dried fruit for food manufacturers in Vietnam: each request is reviewed case by case, with HS code and document checks before any quotation.',
        'Đậu nành, ngô Non-GMO food-grade, hạt và trái cây sấy cho nhà máy thực phẩm tại Việt Nam: mỗi yêu cầu được xem xét theo từng trường hợp, kiểm tra mã HS và chứng từ trước khi báo giá.',
      )),
      item('partner', t('Processing and export packing', 'Sơ chế và đóng gói xuất khẩu'), t(
        'Sorting, processing and packing at partner facilities, confirmed for each proposal.',
        'Phân loại, sơ chế và đóng gói tại cơ sở đối tác, xác nhận theo từng đề xuất.',
      )),
    ],
    related: [
      link('/trade-solutions', t('Products & trade solutions', 'Sản phẩm & giải pháp thương mại')),
      link('/supply-chain', t('From origin to market', 'Từ vùng nguyên liệu đến thị trường')),
    ],
    cta: { desk: true, label: t('Send a sourcing request', 'Gửi yêu cầu nguồn hàng') },
  },
  {
    id: 'trade-services',
    summary: t(
      'Sourcing, HS codes, customs and documentation for cross-border B2B trade.',
      'Tìm nguồn, mã HS, hải quan và chứng từ cho giao thương B2B xuyên biên giới.',
    ),
    lead: t(
      'The trade work around a shipment: matching buyers and suppliers, checking HS codes and import requirements, and preparing the commercial documents. The customs know-how of HMV’s founding team is its foundation.',
      'Phần việc thương mại quanh một lô hàng: kết nối người mua và nhà cung cấp, kiểm tra mã HS và yêu cầu nhập khẩu, chuẩn bị chứng từ thương mại. Kinh nghiệm hải quan của đội ngũ sáng lập HMV là nền tảng.',
    ),
    scope: [
      item('hmv', t('Sourcing & buyer–supplier matching', 'Tìm nguồn & kết nối người mua – nhà cung cấp'), t(
        'A buyer’s requirement matched with suitable suppliers, with HMV as the single commercial contact.',
        'Yêu cầu của người mua được kết nối với nhà cung cấp phù hợp, HMV là đầu mối thương mại duy nhất.',
      )),
      item('hmv', t('HS code & customs advisory', 'Tư vấn mã HS & hải quan'), t(
        'The HS code, import policy, quarantine and certificate-of-origin requirements of a product reviewed before it is quoted.',
        'Rà soát mã HS, chính sách mặt hàng, kiểm dịch và yêu cầu C/O của sản phẩm trước khi báo giá.',
      )),
      item('hmv', t('Trade documentation', 'Chứng từ thương mại'), t(
        'Commercial invoice, packing list and certificate of origin prepared and checked against the buyer’s requirements.',
        'Hóa đơn thương mại, phiếu đóng gói và C/O được chuẩn bị và đối chiếu với yêu cầu của người mua.',
      )),
      item('partner', t('Import & export coordination', 'Điều phối xuất nhập khẩu'), t(
        'Customs declarations and cross-border handovers coordinated through HMV’s partner network.',
        'Khai báo hải quan và bàn giao xuyên biên giới được điều phối qua mạng lưới đối tác của HMV.',
      )),
    ],
    related: [
      link('/regulations', t('Regulations & circulars', 'Thông tư & quy định')),
      link('/logistics#capabilities', t('Customs & port coordination', 'Hải quan & điều phối tại cảng')),
      link('/insights', t('HMV Insights', 'Góc nhìn HMV')),
    ],
    cta: { desk: true, label: t('Send a sourcing request', 'Gửi yêu cầu nguồn hàng') },
  },
  {
    id: 'supply-chain',
    summary: t(
      'Consolidation, freight and warehousing coordination, including the Cargo Program for fulfillment companies.',
      'Điều phối gom hàng, vận chuyển và kho bãi, bao gồm Cargo Program cho doanh nghiệp fulfillment.',
    ),
    lead: t(
      'Moving agricultural and B2B cargo across borders: HMV coordinates the shipment, its customs and its documents; consolidation, warehousing and transport run through HMV’s partner network.',
      'Đưa hàng nông sản và hàng B2B qua biên giới: HMV điều phối lô hàng, thủ tục hải quan và chứng từ; gom hàng, kho bãi và vận tải được thực hiện qua mạng lưới đối tác của HMV.',
    ),
    scope: [
      item('hmv', t('Supply-chain coordination', 'Điều phối chuỗi cung ứng'), t(
        'The route, handovers and documents of a shipment planned together, with one point of contact from pickup to delivery.',
        'Tuyến, các điểm bàn giao và chứng từ của lô hàng được hoạch định cùng nhau, một đầu mối từ lúc nhận đến lúc giao.',
      )),
      item('hmv', t('Customs & trade facilitation', 'Hải quan & thuận lợi hóa thương mại'), t(
        'Customs checks and declarations organised around the shipment before it moves.',
        'Kiểm tra và khai báo hải quan được chuẩn bị cho lô hàng trước khi hàng đi.',
      )),
      item('partner', t('Vietnam–Cambodia consolidation', 'Gom hàng lẻ Việt Nam – Campuchia'), t(
        'Less-than-truckload B2B cargo consolidated between Vietnam and Cambodia, warehouse to warehouse or door to door.',
        'Hàng lẻ B2B được gom giữa Việt Nam và Campuchia, kho đến kho hoặc giao tận nơi.',
      )),
      item('partner', t('Warehousing & freight', 'Kho bãi & vận tải'), t(
        'Warehousing, trucking and ocean freight arranged with partners and confirmed for each shipment.',
        'Kho bãi, vận tải đường bộ và đường biển được bố trí cùng đối tác, xác nhận theo từng lô hàng.',
      )),
    ],
    related: [
      link('/logistics', t('Logistics hub', 'Trung tâm logistics')),
      link('/logistics/vietnam-cambodia-consolidation', t('Vietnam–Cambodia consolidation', 'Gom hàng Việt Nam – Campuchia')),
      link('/packaging-logistics', t('Packaging & freight', 'Đóng gói & vận chuyển')),
    ],
    cta: { to: '/contact?service=logistics', label: t('Send a logistics inquiry', 'Gửi yêu cầu logistics') },
  },
];

const COMMERCE_CARGO = {
  summary: t(
    'A B2B cargo program for fulfillment companies: recurring ePacket volume of their sellers moved to consolidated cargo.',
    'Chương trình cargo B2B cho doanh nghiệp fulfillment: chuyển phần sản lượng ePacket lặp lại của tệp seller sang cargo gom lô.',
  ),
  title: t('Commerce Cargo: a cargo program for fulfillment companies', 'Commerce Cargo: chương trình cargo cho doanh nghiệp fulfillment'),
  lead: t(
    'For fulfillment companies whose sellers ship recurring volumes by ePacket: HMV assesses which part of that volume suits consolidated cargo and runs it on a regular schedule with partners, while you keep your sellers and your margin.',
    'Dành cho doanh nghiệp fulfillment có tệp seller gửi ePacket đều đặn: HMV đánh giá phần sản lượng phù hợp với cargo gom lô và vận hành theo lịch định kỳ cùng đối tác, trong khi bạn giữ nguyên quan hệ và biên lợi nhuận với seller.',
  ),
  audience: {
    title: t('Who it is for', 'Dành cho ai'),
    items: [
      t('Fulfillment companies are HMV’s customers in this program.', 'Doanh nghiệp fulfillment là khách hàng của HMV trong chương trình này.'),
      t('HMV does not sell to, quote or contact your sellers: the relationship stays yours.', 'HMV không bán, không báo giá và không liên hệ seller của bạn: quan hệ với seller thuộc về bạn.'),
      t('Individual sellers: please work through your fulfillment provider. HMV does not take on sellers directly.', 'Seller cá nhân: vui lòng làm việc qua doanh nghiệp fulfillment của bạn. HMV không nhận seller trực tiếp.'),
    ],
  },
  assessment: {
    title: t('Cargo conversion assessment', 'Đánh giá chuyển đổi sang cargo'),
    text: t(
      'From your aggregated volumes, HMV identifies the recurring, multi-SKU flows where consolidated cargo can lower your base cost.',
      'Từ sản lượng tổng hợp của bạn, HMV xác định các dòng hàng lặp lại, nhiều SKU mà cargo gom lô có thể giảm basecost.',
    ),
    inputs: [
      t('Number of SKUs', 'Số lượng SKU'),
      t('Volume in kilograms and CBM', 'Sản lượng theo kg và CBM'),
      t('Shipping frequency', 'Tần suất gửi hàng'),
      t('Origin and destination lanes', 'Tuyến đi và đến'),
    ],
  },
  data: {
    title: t('Data at partner level only', 'Dữ liệu chỉ ở cấp đối tác'),
    text: t(
      'HMV records your aggregated volumes (SKUs, CBM, kilograms, frequency, lanes), never a list of your sellers or their personal data.',
      'HMV ghi nhận sản lượng tổng hợp của bạn (SKU, CBM, kg, tần suất, tuyến), không lưu danh sách seller hay thông tin cá nhân của họ.',
    ),
  },
  scope: [
    item('partner', t('Multi-SKU consolidation', 'Gom lô nhiều SKU'), t(
      'Shipments of several of your sellers consolidated into one cargo lot.',
      'Hàng của nhiều seller trong tệp của bạn được gom thành một lô cargo.',
    )),
    item('partner', t('LCL cargo', 'Cargo LCL'), t('Less-than-container-load cargo on the agreed lanes.', 'Cargo hàng lẻ LCL trên các tuyến đã thống nhất.')),
    item('hmv', t('Export customs & documents', 'Hải quan & chứng từ xuất khẩu'), t(
      'Customs and export documents prepared for each consolidated lot.',
      'Thủ tục hải quan và chứng từ xuất khẩu được chuẩn bị cho từng lô gom.',
    )),
    item('partner', t('A regular schedule', 'Lịch chạy định kỳ'), t('Weekly or monthly departures agreed with you.', 'Lịch chạy theo tuần hoặc tháng thống nhất với bạn.')),
  ],
  note: t(
    'The program is set up with each fulfillment partner: scope, lanes and schedule are agreed in the partnership.',
    'Chương trình được thiết lập riêng với từng đối tác fulfillment: phạm vi, tuyến và lịch chạy được thống nhất trong thỏa thuận hợp tác.',
  ),
  // No intake form on this page: the general logistics form takes free text, where seller details could be kept. The
  // program's own assessment (aggregated volumes only) comes with the Trade Desk flows; until then it points to the line.
  cta: { to: '/ecosystem/supply-chain', label: t('Explore HMV Supply Chain', 'Xem HMV Supply Chain') },
  ctaTitle: t('Working with HMV on a cargo program', 'Hợp tác cùng HMV về chương trình cargo'),
  ctaText: t(
    'Fulfillment partners are onboarded by HMV’s business development team, on aggregated volumes only.',
    'Đối tác fulfillment được đội phát triển kinh doanh của HMV làm việc trực tiếp, chỉ trên sản lượng tổng hợp.',
  ),
};

const CORRIDORS = [
  {
    id: 'us-vietnam',
    summary: t(
      'Non-GMO food-grade soybeans and corn, nuts, dried fruit and food ingredients for manufacturers in Vietnam.',
      'Đậu nành, ngô Non-GMO food-grade, hạt dinh dưỡng, trái cây sấy và nguyên liệu thực phẩm cho nhà sản xuất tại Việt Nam.',
    ),
    goods: [
      t('Non-GMO food-grade soybeans and corn', 'Đậu nành và ngô Non-GMO food-grade'),
      t('Nuts and dried fruit', 'Hạt dinh dưỡng và trái cây sấy'),
      t('Food ingredients', 'Nguyên liệu thực phẩm'),
      t('Selected animal feed ingredients', 'Nguyên liệu thức ăn chăn nuôi chọn lọc'),
    ],
    audience: [
      { label: t('Buyers', 'Người mua'), text: t('Food factories and F&B businesses in Vietnam', 'Nhà máy thực phẩm và doanh nghiệp F&B tại Việt Nam') },
      { label: t('Suppliers', 'Nhà cung cấp'), text: t('U.S. cooperatives and suppliers of Non-GMO and identity-preserved grain', 'Hợp tác xã và nhà cung cấp ngũ cốc Non-GMO, IP tại Hoa Kỳ') },
    ],
    note: t(
      'Duties, licences, GMO rules and quarantine are checked for the product’s HS code when it is quoted; this page states no tariff rate.',
      'Thuế, giấy phép, quy định GMO và kiểm dịch được kiểm tra theo mã HS của sản phẩm khi báo giá; trang này không nêu mức thuế nào.',
    ),
    related: [],
    cta: { desk: true, label: t('Send a sourcing request', 'Gửi yêu cầu nguồn hàng') },
  },
  {
    id: 'vietnam-cambodia-global',
    summary: t(
      'Bananas, passion fruit, spices, dry goods and other agricultural products for international importers.',
      'Chuối, chanh dây, gia vị, hàng khô và các nông sản khác cho nhà nhập khẩu quốc tế.',
    ),
    goods: [
      t('Fresh fruit: bananas, passion fruit, dragon fruit', 'Trái cây tươi: chuối, chanh dây, thanh long'),
      t('Spices and dry goods', 'Gia vị và hàng khô'),
      t('Processing raw materials such as dried cassava chips', 'Nguyên liệu chế biến như sắn lát khô'),
    ],
    audience: [
      { label: t('Buyers', 'Người mua'), text: t('Importers and distributors abroad', 'Nhà nhập khẩu và nhà phân phối nước ngoài') },
      { label: t('Suppliers', 'Nhà cung cấp'), text: t('Farms and pre-processing facilities in Vietnam and Cambodia', 'Nông trại và cơ sở sơ chế tại Việt Nam và Campuchia') },
    ],
    related: [
      link('/products/passion-fruit', t('Passion fruit', 'Chanh dây')),
      link('/products/bananas', t('Cavendish bananas', 'Chuối Cavendish')),
      link('/products/spices', t('Spices', 'Gia vị')),
      link('/products/dried-cassava-chips', t('Dried cassava chips', 'Sắn lát khô')),
    ],
    cta: { desk: true, label: t('Send a sourcing request', 'Gửi yêu cầu nguồn hàng') },
  },
  {
    id: 'vietnam-cambodia',
    summary: t(
      'Consolidated B2B cargo between Vietnam and Cambodia, warehouse to warehouse or door to door.',
      'Gom hàng lẻ B2B giữa Việt Nam và Campuchia, kho đến kho hoặc giao tận nơi.',
    ),
    goods: [
      t('Less-than-truckload B2B cargo', 'Hàng lẻ B2B'),
      t('Shipments of several shippers consolidated into one lot', 'Hàng của nhiều chủ hàng được gom thành một lô'),
    ],
    audience: [
      { label: t('Shippers', 'Chủ hàng'), text: t('Trading and distribution companies, and 3PLs', 'Doanh nghiệp thương mại, phân phối và 3PL') },
    ],
    note: t(
      'Road freight crosses at international border gates. Moc Bai (Tay Ninh) – Bavet is the road crossing between Ho Chi Minh City and Phnom Penh; another gate is assessed when the pickup or delivery point makes it the better route.',
      'Hàng vận chuyển đường bộ đi qua các cửa khẩu quốc tế. Mộc Bài (Tây Ninh) – Bavet là cửa khẩu đường bộ trên tuyến TP. Hồ Chí Minh – Phnom Penh; cửa khẩu khác được đánh giá khi điểm nhận hoặc điểm giao phù hợp hơn.',
    ),
    related: [link('/logistics/vietnam-cambodia-consolidation', t('Vietnam–Cambodia consolidation', 'Gom hàng Việt Nam – Campuchia'))],
    cta: { to: '/logistics/vietnam-cambodia-consolidation#route-assessment', label: t('Request a route assessment', 'Yêu cầu đánh giá tuyến') },
  },
];

const OVERVIEW = {
  ecosystemPage: {
    eyebrow: t('HMV GLOBAL · ECOSYSTEM', 'HMV GLOBAL · HỆ SINH THÁI'),
    title: t('One trade house: three business lines, three trade corridors', 'Một nhà thương mại: ba mảng kinh doanh, ba hành lang thương mại'),
    lead: t(
      'HMV Global is an agriculture-led trade house: agricultural trade, the trade services around it and the supply chain that moves it, organised along the corridors where HMV trades.',
      'HMV Global là nhà thương mại lấy nông nghiệp làm nền tảng: thương mại nông sản, các dịch vụ thương mại đi kèm và chuỗi cung ứng đưa hàng đi, tổ chức theo các hành lang HMV giao thương.',
    ),
    mantra: t(
      'Agriculture is our foundation. Global trade is our business. Supply chain is our advantage.',
      'Nông nghiệp là nền tảng. Thương mại toàn cầu là hoạt động kinh doanh. Chuỗi cung ứng là lợi thế.',
    ),
    lines: t('Business lines', 'Các mảng kinh doanh'),
    matrix: t('Business lines by corridor', 'Mảng kinh doanh theo hành lang'),
    matrixText: t('Which lines work on each trade corridor.', 'Các mảng kinh doanh hoạt động trên từng hành lang thương mại.'),
  },
  corridorsPage: {
    eyebrow: t('HMV GLOBAL · TRADE CORRIDORS', 'HMV GLOBAL · HÀNH LANG THƯƠNG MẠI'),
    title: t('Three trade corridors', 'Ba hành lang thương mại'),
    lead: t(
      'HMV organises its trade along three corridors: each brings together the goods, the buyers and suppliers, and the business lines that work on that route.',
      'HMV tổ chức hoạt động thương mại theo ba hành lang: mỗi hành lang tập hợp hàng hóa, người mua, nhà cung cấp và các mảng kinh doanh hoạt động trên tuyến đó.',
    ),
  },
  labels: {
    lineEyebrow: t('HMV GLOBAL · BUSINESS LINE', 'HMV GLOBAL · MẢNG KINH DOANH'),
    corridorEyebrow: t('HMV GLOBAL · TRADE CORRIDOR', 'HMV GLOBAL · HÀNH LANG THƯƠNG MẠI'),
    cargoEyebrow: t('HMV SUPPLY CHAIN · COMMERCE CARGO', 'HMV SUPPLY CHAIN · COMMERCE CARGO'),
    scope: t('What it covers', 'Phạm vi'),
    hmv: t('By HMV', 'HMV trực tiếp thực hiện'),
    partner: t('Through HMV’s partner network', 'Qua mạng lưới đối tác của HMV'),
    corridors: t('Trade corridors', 'Hành lang thương mại'),
    lines: t('Business lines', 'Mảng kinh doanh'),
    related: t('Related pages', 'Trang liên quan'),
    goods: t('What moves on this corridor', 'Hàng hóa trên hành lang'),
    audience: t('Who it serves', 'Đối tượng'),
    more: t('Learn more', 'Tìm hiểu thêm'),
    program: t('Program', 'Chương trình'),
    yes: t('Works on this corridor', 'Hoạt động trên hành lang này'),
    no: t('Not on this corridor', 'Không hoạt động trên hành lang này'),
    deskTitle: t('Start with what you need', 'Bắt đầu từ nhu cầu của bạn'),
    deskText: t(
      'Send a structured request to the HMV Trade Desk: product, volume, destination and requirements.',
      'Gửi yêu cầu có cấu trúc tới HMV Trade Desk: mặt hàng, sản lượng, điểm đến và yêu cầu.',
    ),
    desk: t('Open HMV Trade Desk', 'Mở HMV Trade Desk'),
  },
};

const byId = (list, copy) => list.map(entry => ({ ...entry, ...copy.find(c => c.id === entry.id) }));

/** The pages' copy in `lang`, on the architecture: the lines, Commerce Cargo, the corridors and the shared labels. */
export const ecosystem = lang => {
  const copy = resolve({ ...OVERVIEW, lines: LINES, commerceCargo: COMMERCE_CARGO, corridors: CORRIDORS }, lang);
  const arch = architecture(lang);
  return {
    ...copy,
    lines: byId(arch.lines, copy.lines),
    commerceCargo: { ...arch.commerceCargo, ...copy.commerceCargo },
    corridors: byId(arch.corridors, copy.corridors),
  };
};
