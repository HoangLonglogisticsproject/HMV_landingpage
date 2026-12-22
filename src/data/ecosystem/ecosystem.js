// The copy of the brand architecture's pages (the ecosystem, the business lines, Commerce Cargo, the corridors), merged by id
// with architecture.js (names, URLs, which line works on which corridor).
//
// `delivery` of a scope item, who performs it:
// - 'hmv': HMV Global itself manages or performs it;
// - 'ecosystem': organised and operated within the HMV ecosystem, HMV's integrated logistics operation, which can involve
//   more than one legal entity. The copy never names an entity, never states how entities are related and never presents
//   them as one company; it tells the contracting party, the invoicing party and the operating service provider apart
//   (labels.ecosystemNote). A step whose performing entity is not established stays at this level, never 'hmv';
// - 'partner': an independent third party (a shipping line, an airline, a destination agent, a processing facility),
//   never presented as HMV's own.
// `status: 'proposed'` marks what is in development (the U.S. corridor and its sourcing, Commerce Cargo): shown as such,
// never as an established supply or operation. LTL (less than truckload, road) is never called CFS–CFS, an LCL mode
// offered only where CFS operation at both ends of a route is confirmed. The copy names no company, asserts no ownership of a facility or vehicle,
// states no figure (claims come from the claim registry) and no tariff rate: duties and requirements are checked per HS
// code when quoting.
import { resolve } from '@/data/localized.js';
import { architecture } from './architecture.js';

const t = (en, vi) => lang => ({ en, vi })[lang];
const item = (delivery, title, text, status) => ({ delivery, title, text, ...(status && { status }) });
const mode = (term, text) => ({ term, text });
const link = (to, label) => ({ to, label });

const LINES = [
  {
    id: 'agri-trade',
    summary: t(
      'Agricultural products from Vietnam and Cambodia for international buyers; U.S. agricultural sourcing for manufacturers in Vietnam is in development.',
      'Nông sản Việt Nam và Campuchia cho người mua quốc tế; nguồn nông sản Hoa Kỳ cho nhà sản xuất tại Việt Nam đang trong giai đoạn phát triển.',
    ),
    lead: t(
      'B2B trade of agricultural products, sourced against the buyer’s specification: Vietnamese and Cambodian produce for importers and distributors abroad. U.S. food-grade ingredients for food manufacturers in Vietnam are a line in development: HMV does not yet take U.S. sourcing requests through this website.',
      'Giao thương B2B nông sản, tìm nguồn theo quy cách của người mua: nông sản Việt Nam và Campuchia cho nhà nhập khẩu, nhà phân phối nước ngoài. Nguyên liệu thực phẩm Hoa Kỳ cho nhà máy thực phẩm tại Việt Nam là hướng đang phát triển: HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này.',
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
      item('hmv', t('U.S. agricultural sourcing for Vietnam', 'Nguồn nông sản Hoa Kỳ cho Việt Nam'), t(
        'Product groups under study: Non-GMO food-grade soybeans and corn, nuts and dried fruit for food manufacturers in Vietnam. No U.S. supply source is established, and HMV does not yet take U.S. sourcing requests through this website. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed.',
        'Nhóm hàng đang nghiên cứu: đậu nành, ngô Non-GMO food-grade, hạt và trái cây sấy cho nhà máy thực phẩm tại Việt Nam. Chưa có nguồn cung Hoa Kỳ được xác lập, và HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch.',
      ), 'proposed'),
      item('partner', t('Processing and export packing', 'Sơ chế và đóng gói xuất khẩu'), t(
        'Sorting, processing and packing at independent processing facilities, confirmed for each proposal.',
        'Phân loại, sơ chế và đóng gói tại cơ sở chế biến độc lập, xác nhận theo từng đề xuất.',
      )),
    ],
    related: [
      link('/trade-solutions', t('Products & trade solutions', 'Sản phẩm & giải pháp thương mại')),
      link('/supply-chain', t('From origin to market', 'Từ vùng nguyên liệu đến thị trường')),
    ],
    // The Trade Desk takes the catalog's Vietnamese and Cambodian products only: the label says which supply it is for, so
    // the U.S. sourcing in development above is not read as one it takes.
    cta: { desk: true, label: t('Request Vietnam & Cambodia Agricultural Supply', 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia') },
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
      item('ecosystem', t('Customs clearance & cross-border handover', 'Thông quan & bàn giao xuyên biên giới'), t(
        'Customs declarations and cross-border handovers organised for each shipment; the declarations are lodged by the party licensed to do so.',
        'Khai báo hải quan và bàn giao xuyên biên giới được tổ chức theo từng lô hàng; việc khai báo do đơn vị có chức năng thực hiện.',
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
      'Consolidation, freight and warehousing organised and operated within the HMV ecosystem, and a Cargo Program in development for fulfillment companies.',
      'Gom hàng, vận tải và kho bãi do hệ sinh thái HMV tổ chức và vận hành, cùng Cargo Program đang phát triển cho doanh nghiệp fulfillment.',
    ),
    lead: t(
      'Moving agricultural and B2B cargo across borders: consolidation, warehousing and road transport organised and operated within the HMV ecosystem, with the customs formalities organised for each shipment. Shipping lines, airlines and destination agents are independent partners.',
      'Đưa hàng nông sản và hàng B2B qua biên giới: gom hàng, kho bãi và vận tải đường bộ do hệ sinh thái HMV tổ chức và vận hành, thủ tục hải quan được tổ chức theo từng lô hàng. Hãng tàu, hãng hàng không và đại lý tại điểm đến là đối tác độc lập.',
    ),
    scope: [
      item('hmv', t('Supply-chain coordination', 'Điều phối chuỗi cung ứng'), t(
        'The route, handovers and documents of a shipment planned together, with one point of contact from pickup to delivery.',
        'Tuyến, các điểm bàn giao và chứng từ của lô hàng được hoạch định cùng nhau, một đầu mối từ lúc nhận đến lúc giao.',
      )),
      item('ecosystem', t('Customs & trade facilitation', 'Hải quan & thuận lợi hóa thương mại'), t(
        'Customs checks and the documents for declaration and clearance, prepared before the shipment moves.',
        'Kiểm tra hải quan và hồ sơ khai báo, thông quan, chuẩn bị trước khi hàng đi.',
      )),
      item('ecosystem', t('Vietnam–Cambodia consolidation', 'Gom hàng lẻ Việt Nam – Campuchia'), t(
        'HMV arranges road-based LTL consolidation between Vietnam and Cambodia for shipments that do not require a dedicated truck. Pickup, border formalities and delivery arrangements in Cambodia are confirmed for each shipment.',
        'HMV tổ chức ghép hàng lẻ bằng đường bộ giữa Việt Nam và Campuchia, phù hợp với những lô hàng chưa đủ một xe riêng. Phương án nhận hàng, cửa khẩu, thủ tục hải quan và giao hàng tại Campuchia được xác nhận theo từng lô.',
      )),
      item('ecosystem', t('Warehousing & road transport', 'Kho bãi & vận tải đường bộ'), t(
        'Warehousing, cargo handling and road transport, arranged for each shipment.',
        'Kho bãi, xếp dỡ và vận tải đường bộ, bố trí theo từng lô hàng.',
      )),
      item('partner', t('Sea & air freight', 'Vận tải biển & hàng không'), t(
        'Sea and air legs booked with shipping lines, airlines and their agents, which are independent carriers.',
        'Chặng biển và hàng không được đặt với hãng tàu, hãng hàng không và đại lý của họ, là các đơn vị vận chuyển độc lập.',
      )),
      item('partner', t('Destination agents', 'Đại lý tại điểm đến'), t(
        'Clearance and delivery in a foreign destination by a local agent where the route requires one.',
        'Thông quan và giao hàng tại nước đến do đại lý địa phương thực hiện khi tuyến cần.',
      )),
    ],
    // Four scopes of a shipment, quoted separately and never merged into one: what each covers, from where to where.
    modes: {
      title: t('Service modes', 'Hình thức dịch vụ'),
      text: t('Four different scopes, each quoted for what it covers.', 'Bốn phạm vi khác nhau, mỗi hình thức được báo giá theo đúng phạm vi.'),
      items: [
        mode(t('CFS–CFS', 'CFS–CFS'), t(
          'LCL cargo is consolidated at origin and deconsolidated at destination. Under a CFS–CFS service, cargo is delivered to the origin CFS and collected from the destination CFS.',
          'Hàng LCL được gom tại đầu xuất và tách lô tại đầu nhập. Với dịch vụ CFS–CFS, hàng được giao tại kho CFS đầu xuất và nhận tại kho CFS đầu nhập.',
        )),
        mode(t('Port-to-port', 'Cảng đến cảng (Port-to-Port)'), t('From the port of loading to the port of discharge.', 'Từ cảng đi đến cảng đến.')),
        mode(t('Warehouse-to-warehouse', 'Kho đến kho (Warehouse-to-Warehouse)'), t('From the shipper’s warehouse to the consignee’s warehouse.', 'Từ kho của người gửi đến kho của người nhận.')),
        mode(t('Door-to-door', 'Tận nơi (Door-to-Door)'), t('From the shipper’s premises to the consignee’s premises.', 'Từ địa điểm của người gửi đến địa điểm của người nhận.')),
      ],
      note: t(
        'LTL (less than truckload) is road consolidation, as between Vietnam and Cambodia, and is not a CFS–CFS service. CFS–CFS is offered only where CFS operation at both ends of the route is confirmed.',
        'LTL (hàng lẻ ghép xe tải) là ghép hàng bằng đường bộ, như tuyến Việt Nam – Campuchia, và không phải dịch vụ CFS–CFS. CFS–CFS chỉ được cung cấp khi khả năng khai thác CFS tại hai đầu tuyến được xác nhận.',
      ),
    },
    related: [
      link('/logistics', t('Logistics hub', 'Trung tâm logistics')),
      link('/logistics/vietnam-cambodia-consolidation', t('Vietnam–Cambodia consolidation', 'Gom hàng Việt Nam – Campuchia')),
      link('/packaging-logistics', t('Packaging & freight', 'Đóng gói & vận chuyển')),
    ],
    cta: { to: '/contact?service=logistics', label: t('Send a logistics inquiry', 'Gửi yêu cầu logistics') },
  },
];

const COMMERCE_CARGO = {
  // Proposed and on the roadmap: the logistics capability of the ecosystem does not make the program a commercial operation.
  status: 'proposed',
  summary: t(
    'A B2B cargo program in development for fulfillment companies: recurring ePacket volume of their sellers moved to consolidated cargo.',
    'Chương trình cargo B2B đang phát triển cho doanh nghiệp fulfillment: chuyển phần sản lượng ePacket lặp lại của tệp seller sang cargo gom lô.',
  ),
  title: t('Commerce Cargo: a cargo program for fulfillment companies', 'Commerce Cargo: chương trình cargo cho doanh nghiệp fulfillment'),
  lead: t(
    'For fulfillment companies whose sellers ship recurring volumes by ePacket: HMV assesses which part of that volume suits consolidated cargo, to run it on a regular schedule within the HMV ecosystem while you keep your sellers and your margin.',
    'Dành cho doanh nghiệp fulfillment có tệp seller gửi ePacket đều đặn: HMV đánh giá phần sản lượng phù hợp với cargo gom lô, để vận hành theo lịch định kỳ trong hệ sinh thái HMV trong khi bạn giữ nguyên quan hệ và biên lợi nhuận với seller.',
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
    item('ecosystem', t('Multi-SKU consolidation', 'Gom lô nhiều SKU'), t(
      'Shipments of several of your sellers consolidated into one cargo lot.',
      'Hàng của nhiều seller trong tệp của bạn được gom thành một lô cargo.',
    )),
    item('ecosystem', t('Export customs & documents', 'Hải quan & chứng từ xuất khẩu'), t(
      'Customs declarations and export documents prepared for each consolidated lot.',
      'Khai báo hải quan và chứng từ xuất khẩu được chuẩn bị cho từng lô gom.',
    )),
    item('ecosystem', t('A regular schedule', 'Lịch chạy định kỳ'), t('Weekly or monthly departures agreed with you.', 'Lịch chạy theo tuần hoặc tháng thống nhất với bạn.')),
    item('partner', t('International LCL legs', 'Chặng quốc tế LCL'), t(
      'Less-than-container-load cargo on the agreed lanes, carried by shipping lines or airlines.',
      'Cargo hàng lẻ LCL trên các tuyến đã thống nhất, do hãng tàu hoặc hãng hàng không vận chuyển.',
    )),
  ],
  note: t(
    'In development: the program is not yet in commercial operation. Scope, lanes, volumes and schedule are agreed with each fulfillment partner.',
    'Đang phát triển: chương trình chưa đi vào khai thác thương mại. Phạm vi, tuyến, sản lượng và lịch chạy được thống nhất với từng đối tác fulfillment.',
  ),
  // No intake form on this page: the general logistics form takes free text, where seller details could be kept. The
  // program's own assessment (aggregated volumes only) comes with the Trade Desk flows; until then it points to the line.
  cta: { to: '/ecosystem/supply-chain', label: t('Explore HMV Supply Chain', 'Xem HMV Supply Chain') },
  ctaTitle: t('Working with HMV on a cargo program', 'Hợp tác cùng HMV về chương trình cargo'),
  // On HMV Supply Chain, beside its logistics inquiry: that form is not the program's intake (it takes free text).
  intakeNote: t(
    'Not taken through the logistics inquiry: fulfillment partners are onboarded by HMV’s business development team, on aggregated volumes only.',
    'Không tiếp nhận qua yêu cầu logistics: đối tác fulfillment được đội phát triển kinh doanh của HMV làm việc trực tiếp, chỉ trên sản lượng tổng hợp.',
  ),
  ctaText: t(
    'Fulfillment partners are onboarded by HMV’s business development team, on aggregated volumes only.',
    'Đối tác fulfillment được đội phát triển kinh doanh của HMV làm việc trực tiếp, chỉ trên sản lượng tổng hợp.',
  ),
};

const CORRIDORS = [
  {
    id: 'us-vietnam',
    // Proposed: no U.S. supply source is established, and the import rules stay to be validated per HS code.
    status: 'proposed',
    summary: t(
      'Product groups under study for manufacturers in Vietnam: Non-GMO food-grade soybeans and corn, nuts, dried fruit and food ingredients.',
      'Nhóm hàng đang nghiên cứu cho nhà sản xuất tại Việt Nam: đậu nành, ngô Non-GMO food-grade, hạt dinh dưỡng, trái cây sấy và nguyên liệu thực phẩm.',
    ),
    // Not "what moves on this corridor": nothing moves yet.
    goodsTitle: t('Product groups under study', 'Nhóm hàng đang nghiên cứu'),
    goods: [
      t('Non-GMO food-grade soybeans and corn', 'Đậu nành và ngô Non-GMO food-grade'),
      t('Nuts and dried fruit', 'Hạt dinh dưỡng và trái cây sấy'),
      t('Food ingredients', 'Nguyên liệu thực phẩm'),
      t('Selected animal feed ingredients', 'Nguyên liệu thức ăn chăn nuôi chọn lọc'),
    ],
    audience: [
      { label: t('Buyers targeted', 'Người mua hướng tới'), text: t('Food factories and F&B businesses in Vietnam', 'Nhà máy thực phẩm và doanh nghiệp F&B tại Việt Nam') },
      { label: t('Suppliers sought', 'Nhà cung cấp hướng tới'), text: t('U.S. cooperatives and suppliers of Non-GMO and identity-preserved grain', 'Hợp tác xã và nhà cung cấp ngũ cốc Non-GMO, IP tại Hoa Kỳ') },
    ],
    note: t(
      'No U.S. supply source is established yet. Duties, licences, GMO rules and quarantine depend on each product’s HS code and must be verified before any transaction; this page states no tariff rate.',
      'Chưa có nguồn cung Hoa Kỳ được xác lập. Thuế, giấy phép, quy định GMO và kiểm dịch phụ thuộc mã HS của từng sản phẩm và cần được xác minh trước mọi giao dịch; trang này không nêu mức thuế nào.',
    ),
    related: [],
    // No call to action: no intake on the site takes a product outside the catalog (the Trade Desk and the Quick RFQ
    // recognise catalog products only, the general logistics form is for shipments), so the page says so instead.
    notice: t(
      'This corridor is in development: HMV does not yet take U.S. sourcing requests through this website. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed.',
      'Hành lang này đang trong giai đoạn phát triển: HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch.',
    ),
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
      'Road-based LTL consolidation between Vietnam and Cambodia for B2B shipments that do not require a dedicated truck, organised within the HMV ecosystem.',
      'Ghép hàng lẻ bằng đường bộ (LTL) giữa Việt Nam và Campuchia cho lô hàng B2B chưa đủ một xe riêng, do hệ sinh thái HMV tổ chức.',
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
    title: t('The HMV Global ecosystem: three business lines, three trade corridors', 'Hệ sinh thái HMV Global: ba mảng kinh doanh, ba hành lang thương mại'),
    lead: t(
      'HMV Global is a multi-service ecosystem: agricultural trade, the trade services around it and the supply chain that moves it, organised along the corridors where HMV trades.',
      'HMV Global là hệ sinh thái đa dịch vụ: thương mại nông sản, các dịch vụ thương mại đi kèm và chuỗi cung ứng đưa hàng đi, tổ chức theo các hành lang HMV giao thương.',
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
    ecosystem: t('Operated within the HMV ecosystem', 'Vận hành trong hệ sinh thái HMV'),
    partner: t('With independent partners', 'Cùng đối tác độc lập'),
    // More than one legal entity can take part: three roles told apart, none implied to be HMV, no process claimed as done.
    ecosystemNote: t(
      'Services of the HMV ecosystem can involve more than one legal entity. The contracting party, the invoicing party and the operating service provider of a service may differ: each is to be identified in the commercial documents of that service.',
      'Dịch vụ trong hệ sinh thái HMV có thể có nhiều pháp nhân tham gia. Bên ký hợp đồng, bên xuất hóa đơn và đơn vị vận hành dịch vụ có thể khác nhau: từng bên cần được xác định trong chứng từ thương mại của dịch vụ đó.',
    ),
    proposed: t('In development', 'Đang phát triển'),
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
