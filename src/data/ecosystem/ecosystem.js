// The copy of HMV Global's business architecture (the overview, the business lines, the supply-chain capability, the cargo
// program, the corridors), merged by id with architecture.js (names, URLs, which line works on which corridor). The
// Agricultural Trade line has its page under /ecosystem; Sourcing & International Trade and Logistics Services are their
// service pages (/trade-solutions, /logistics), which show their scope from here.
//
// `delivery` of a scope item or a capability step, who performs it:
// - 'hmv': HMV Global itself manages or performs it;
// - 'ecosystem': arranged through the HMV ecosystem, which can involve more than one legal entity. The copy never names an
//   entity, never states how entities are related, never presents them as one company and claims no facility, vehicle or
//   operating capacity; it tells the contracting party, the invoicing party and the operating service provider apart
//   (labels.ecosystemNote). A step whose performing entity is not established stays at this level, never 'hmv';
// - 'partner': an independent third party (a shipping line, an airline, a destination agent, a processor, a laboratory),
//   never presented as HMV's own.
// `status: 'proposed'` marks what is in development (the U.S. corridor and its sourcing, the cargo program): shown as such,
// never as an established supply or operation. LTL (less than truckload, road) is never called CFS–CFS, an LCL mode
// offered only where CFS operation at both ends of a route is confirmed. The copy states no figure (claims need evidence)
// and no tariff rate: duties and requirements are checked per HS code when quoting.
import { resolve } from '@/data/localized.js';
import { architecture } from './architecture.js';

const t = (en, vi) => lang => ({ en, vi })[lang];
const item = (delivery, title, text, status) => ({ delivery, title, text, ...(status && { status }) });
const mode = (term, text) => ({ term, text });
const link = (to, label) => ({ to, label });

// The calls to action by need, shared by the pages that lead to more than one line.
const INTENTS = [
  { desk: true, label: t('Request agricultural supply', 'Gửi yêu cầu nguồn nông sản'), source: 'agri' },
  { desk: true, mode: 'sourcing', label: t('Send a sourcing request', 'Gửi yêu cầu tìm nguồn hàng'), source: 'sourcing' },
  { to: '/contact?service=logistics', label: t('Send a logistics inquiry', 'Gửi yêu cầu logistics'), source: 'logistics' },
];

const CUSTOMS = item('ecosystem', t('Customs clearance & cross-border handover', 'Thông quan & bàn giao xuyên biên giới'), t(
  'Customs declarations and cross-border handovers organised for each shipment; the declarations are lodged by the party licensed to do so.',
  'Khai báo hải quan và bàn giao xuyên biên giới được tổ chức theo từng lô hàng; việc khai báo do đơn vị có chức năng thực hiện.',
));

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
      link('/products/dried-cassava-chips', t('Dried cassava chips', 'Sắn lát khô')),
      link('/products/passion-fruit', t('Golden passion fruit', 'Chanh dây vàng')),
      link('/supply-chain', t('Integrated supply chain', 'Chuỗi cung ứng tích hợp')),
    ],
    // The Trade Desk's catalogue path: the label says which supply it is for, so the U.S. sourcing in development above is
    // not read as one it takes.
    cta: { desk: true, label: t('Request Vietnam & Cambodia Agricultural Supply', 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia') },
  },
  {
    id: 'sourcing-trade',
    summary: t(
      'Sourcing on request across B2B product groups, commercial negotiation, contract coordination and trade documentation: each request reviewed before any proposal.',
      'Tìm nguồn theo yêu cầu cho nhiều nhóm hàng B2B, đàm phán thương mại, điều phối hợp đồng và chứng từ thương mại: mỗi yêu cầu được xem xét trước khi đề xuất.',
    ),
    scope: [
      item('hmv', t('Sourcing on request', 'Tìm nguồn theo yêu cầu'), t(
        'A buyer’s requirement, in HMV’s catalogue or outside it, assessed and matched with suitable suppliers, with HMV as the single commercial contact. Nothing is confirmed before HMV makes a proposal.',
        'Yêu cầu của người mua, trong hay ngoài danh mục của HMV, được đánh giá và kết nối với nhà cung cấp phù hợp, HMV là đầu mối thương mại duy nhất. Chưa có cam kết nào trước khi HMV đưa ra đề xuất.',
      )),
      item('hmv', t('Negotiation & contract coordination', 'Đàm phán & điều phối hợp đồng'), t(
        'Commercial terms negotiated with suppliers, including in Chinese, and the contract coordinated between the parties; HMV’s role is stated in each proposal.',
        'Điều kiện thương mại được đàm phán với nhà cung cấp, kể cả bằng tiếng Trung, và hợp đồng được điều phối giữa các bên; vai trò của HMV được nêu trong từng đề xuất.',
      )),
      item('hmv', t('HS code & import requirements', 'Mã HS & yêu cầu nhập khẩu'), t(
        'The HS code, import policy, quarantine and certificate-of-origin requirements of a product reviewed before it is quoted.',
        'Rà soát mã HS, chính sách mặt hàng, kiểm dịch và yêu cầu C/O của sản phẩm trước khi báo giá.',
      )),
      item('hmv', t('Trade documentation', 'Chứng từ thương mại'), t(
        'Commercial invoice, packing list and certificate of origin prepared and checked against the buyer’s requirements.',
        'Hóa đơn thương mại, phiếu đóng gói và C/O được chuẩn bị và đối chiếu với yêu cầu của người mua.',
      )),
      CUSTOMS,
      item('partner', t('Suppliers & inspection', 'Nhà cung cấp & giám định'), t(
        'Producers, processors and inspection or testing laboratories are independent parties, confirmed for each transaction.',
        'Nhà sản xuất, cơ sở chế biến và đơn vị giám định, kiểm nghiệm là các bên độc lập, được xác nhận theo từng giao dịch.',
      )),
    ],
    cta: INTENTS[1],
  },
  {
    id: 'logistics',
    summary: t(
      'Logistics for trade: customs and port coordination, Vietnam–Cambodia road consolidation, freight arrangements and export packing, quoted for each shipment.',
      'Logistics phục vụ thương mại: điều phối hải quan và cảng, ghép hàng đường bộ Việt Nam – Campuchia, thu xếp vận tải và đóng gói xuất khẩu, báo giá theo từng lô.',
    ),
    scope: [
      item('hmv', t('Shipment coordination', 'Điều phối lô hàng'), t(
        'The route, handovers and documents of a shipment planned together, with one point of contact from pickup to delivery.',
        'Tuyến, các điểm bàn giao và chứng từ của lô hàng được hoạch định cùng nhau, một đầu mối từ lúc nhận đến lúc giao.',
      )),
      item('ecosystem', t('Customs & trade facilitation', 'Hải quan & thuận lợi hóa thương mại'), t(
        'Customs checks and the documents for declaration and clearance, prepared before the shipment moves; the declarations are lodged by the party licensed to do so.',
        'Kiểm tra hải quan và hồ sơ khai báo, thông quan, chuẩn bị trước khi hàng đi; việc khai báo do đơn vị có chức năng thực hiện.',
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
    cta: INTENTS[2],
  },
];

// The integrated supply chain: how the lines work together. Not a service of its own and not logistics: each step names who
// performs it and the line that serves it.
const SUPPLY_CHAIN = {
  eyebrow: t('HMV GLOBAL · INTEGRATED SUPPLY CHAIN', 'HMV GLOBAL · CHUỖI CUNG ỨNG TÍCH HỢP'),
  title: t('Integrated supply chain: one point of contact, from sourcing to delivery', 'Chuỗi cung ứng tích hợp: một đầu mối, từ nguồn hàng đến giao hàng'),
  summary: t(
    'The coordination behind every HMV transaction: sourcing, quality, documents and logistics planned together, with one commercial point of contact.',
    'Phần điều phối phía sau mọi giao dịch của HMV: nguồn hàng, chất lượng, chứng từ và logistics được hoạch định cùng nhau, với một đầu mối thương mại.',
  ),
  lead: t(
    'Not a separate service: the way HMV’s business lines work together. Each step is carried out by HMV, through the HMV ecosystem or by an independent partner, as confirmed in each proposal.',
    'Không phải một dịch vụ riêng: đó là cách các mảng kinh doanh của HMV phối hợp với nhau. Mỗi bước do HMV, qua hệ sinh thái HMV hoặc đối tác độc lập thực hiện, như được xác nhận trong từng đề xuất.',
  ),
  stepsTitle: t('The steps of a transaction', 'Các bước của một giao dịch'),
  steps: [
    { ...item('hmv', t('Sourcing & suppliers', 'Nguồn hàng & nhà cung cấp'), t(
      'Supply matched to the buyer’s specification: from HMV’s agricultural catalogue, or sourced on request.',
      'Nguồn hàng theo quy cách của người mua: từ danh mục nông sản của HMV, hoặc tìm nguồn theo yêu cầu.',
    )), lines: ['agri-trade', 'sourcing-trade'] },
    { ...item('hmv', t('Quality & specification', 'Chất lượng & quy cách'), t(
      'Grades, sampling and testing agreed before any commitment; analyses are made by independent laboratories when the buyer or the market requires them.',
      'Phân hạng, lấy mẫu và kiểm nghiệm được thống nhất trước mọi cam kết; phân tích do phòng thí nghiệm độc lập thực hiện khi người mua hoặc thị trường yêu cầu.',
    )), lines: ['agri-trade', 'sourcing-trade'] },
    { ...item('hmv', t('Documents & compliance', 'Chứng từ & tuân thủ'), t(
      'Commercial documents prepared and import requirements reviewed for each product; customs declarations are lodged by the party licensed to do so.',
      'Chứng từ thương mại được chuẩn bị và yêu cầu nhập khẩu được rà soát cho từng sản phẩm; việc khai báo hải quan do đơn vị có chức năng thực hiện.',
    )), lines: ['sourcing-trade'] },
    { ...item('ecosystem', t('Logistics coordination', 'Điều phối logistics'), t(
      'Consolidation, transport and handovers arranged for each shipment, with independent carriers for sea and air legs.',
      'Gom hàng, vận tải và bàn giao được bố trí theo từng lô hàng, với các hãng vận chuyển độc lập cho chặng biển và hàng không.',
    )), lines: ['logistics'] },
    { ...item('hmv', t('One commercial point of contact', 'Một đầu mối thương mại'), t(
      'One team follows the transaction from the request to delivery; the responsibilities of each party are set in each contract.',
      'Một đội ngũ theo dõi giao dịch từ khi nhận yêu cầu đến khi giao hàng; trách nhiệm của từng bên được xác định trong từng hợp đồng.',
    )), lines: [] },
  ],
  linesTitle: t('The business lines it connects', 'Các mảng kinh doanh được kết nối'),
  // How it differs from a distributor or a forwarder: the product and the trade on one side, the shipment on the other, one contact for both.
  difference: t(
    'A distributor sells what it holds; a forwarder moves what others sold. HMV works on both sides of a transaction, the product and its trade terms, and the documents and shipment, through one point of contact.',
    'Nhà phân phối bán hàng mình có; đơn vị giao nhận vận chuyển hàng người khác đã bán. HMV làm việc ở cả hai phía của giao dịch, sản phẩm và điều kiện thương mại, chứng từ và lô hàng, qua một đầu mối.',
  ),
  ctaTitle: t('Start with what you need', 'Bắt đầu từ nhu cầu của bạn'),
  ctaText: t(
    'Agricultural products, a sourcing request for another product, or a shipment: each request goes to the team that handles it.',
    'Nông sản, yêu cầu tìm nguồn cho sản phẩm khác, hay một lô hàng: mỗi yêu cầu được chuyển đến bộ phận phụ trách.',
  ),
};

const COMMERCE_CARGO = {
  // Proposed and on the roadmap: the logistics services do not make the program a commercial operation.
  status: 'proposed',
  summary: t(
    'A B2B cargo program in development for fulfillment companies: recurring ePacket volume of their sellers moved to consolidated cargo.',
    'Chương trình cargo B2B đang phát triển cho doanh nghiệp fulfillment: chuyển phần sản lượng ePacket lặp lại của tệp seller sang cargo gom lô.',
  ),
  title: t('A cargo program for fulfillment companies', 'Chương trình cargo cho doanh nghiệp fulfillment'),
  lead: t(
    'For fulfillment companies whose sellers ship recurring volumes by ePacket: HMV is developing an assessment of which part of that volume suits consolidated cargo on a regular schedule, while you keep your sellers and your margin.',
    'Dành cho doanh nghiệp fulfillment có tệp seller gửi ePacket đều đặn: HMV đang phát triển phương án đánh giá phần sản lượng phù hợp với cargo gom lô theo lịch định kỳ, trong khi bạn giữ nguyên quan hệ và biên lợi nhuận với seller.',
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
      'From your aggregated volumes, the assessment identifies the recurring, multi-SKU flows where consolidated cargo could lower your base cost.',
      'Từ sản lượng tổng hợp của bạn, phần đánh giá xác định các dòng hàng lặp lại, nhiều SKU mà cargo gom lô có thể giảm basecost.',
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
      'Customs declarations and export documents prepared for each consolidated lot; the declarations are lodged by the party licensed to do so.',
      'Khai báo hải quan và chứng từ xuất khẩu được chuẩn bị cho từng lô gom; việc khai báo do đơn vị có chức năng thực hiện.',
    )),
    item('ecosystem', t('A regular schedule', 'Lịch chạy định kỳ'), t('Weekly or monthly departures agreed with you.', 'Lịch chạy theo tuần hoặc tháng thống nhất với bạn.')),
    item('partner', t('International LCL legs', 'Chặng quốc tế LCL'), t(
      'Less-than-container-load cargo on the agreed lanes, carried by shipping lines or airlines.',
      'Cargo hàng lẻ LCL trên các tuyến đã thống nhất, do hãng tàu hoặc hãng hàng không vận chuyển.',
    )),
  ],
  note: t(
    'In development: the program is not yet in commercial operation. Scope, lanes, volumes and schedule would be agreed with each fulfillment partner.',
    'Đang phát triển: chương trình chưa đi vào khai thác thương mại. Phạm vi, tuyến, sản lượng và lịch chạy sẽ được thống nhất với từng đối tác fulfillment.',
  ),
  // On Logistics Services, beside its logistics inquiry: that form takes free text, where seller details could be kept, so it
  // is not the program's intake.
  intakeNote: t(
    'Not taken through the logistics inquiry: the program has its own assessment request, on aggregated volumes only.',
    'Không tiếp nhận qua yêu cầu logistics: chương trình có yêu cầu đánh giá riêng, chỉ trên sản lượng tổng hợp.',
  ),
  // The program's intake (POST /api/commerce-cargo): aggregated volumes and choices, no free text, so no field can carry a
  // seller's name or contact; the server refuses any other key.
  form: {
    title: t('Request a cargo conversion assessment', 'Yêu cầu đánh giá chuyển đổi sang cargo'),
    lead: t(
      'For fulfillment companies. HMV’s business development team reviews your aggregated volumes and replies; the request confirms no service while the program is in development. The form takes your company’s totals and your own contact only: no seller names or contact details.',
      'Dành cho doanh nghiệp fulfillment. Đội phát triển kinh doanh của HMV xem xét sản lượng tổng hợp của bạn và phản hồi; yêu cầu này chưa xác nhận dịch vụ khi chương trình còn đang phát triển. Biểu mẫu chỉ nhận số liệu tổng của doanh nghiệp và thông tin liên hệ của chính bạn: không nhận tên hay thông tin liên hệ của seller.',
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
      phone: t('WhatsApp / phone', 'WhatsApp / điện thoại'),
    },
    // No example figure: the pages state none (a figure is a claim).
    hints: { skus: t('Digits only', 'Chỉ nhập chữ số'), monthlyKg: t('Digits only', 'Chỉ nhập chữ số'), monthlyCbm: t('Digits only', 'Chỉ nhập chữ số') },
    choose: t('Select', 'Chọn'),
    optional: t('optional', 'không bắt buộc'),
    consent: t('HMV may contact me about this request.', 'Tôi đồng ý để HMV liên hệ về yêu cầu này.'),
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
      'consent.contact': t('Confirm that HMV may contact you.', 'Xác nhận HMV có thể liên hệ với bạn.'),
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
    // No call to action: HMV does not take U.S. sourcing requests through the site yet, so the page says so instead.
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
    // The corridor's goods are the catalogue's Vietnamese and Cambodian products: the Trade Desk's catalogue path.
    cta: { desk: true, label: t('Request Vietnam & Cambodia Agricultural Supply', 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia') },
  },
  {
    id: 'vietnam-cambodia',
    summary: t(
      'Road-based LTL consolidation between Vietnam and Cambodia for B2B shipments that do not require a dedicated truck, arranged for each shipment.',
      'Ghép hàng lẻ bằng đường bộ (LTL) giữa Việt Nam và Campuchia cho lô hàng B2B chưa đủ một xe riêng, bố trí theo từng lô hàng.',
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
    eyebrow: t('HMV GLOBAL · BUSINESS', 'HMV GLOBAL · HOẠT ĐỘNG KINH DOANH'),
    title: t('Three business lines, one integrated supply chain', 'Ba mảng kinh doanh, một chuỗi cung ứng tích hợp'),
    lead: t(
      'HMV Global is an international trading company: agricultural trade, sourcing and international trade, and logistics services, connected by one integrated supply chain and organised along the corridors where HMV trades.',
      'HMV Global là doanh nghiệp thương mại quốc tế: thương mại nông sản, tìm nguồn và thương mại quốc tế, dịch vụ logistics, được kết nối bằng một chuỗi cung ứng tích hợp và tổ chức theo các hành lang HMV giao thương.',
    ),
    mantra: t(
      'Agriculture is our foundation. Global trade is our business. Supply chain is our advantage.',
      'Nông nghiệp là nền tảng. Thương mại toàn cầu là hoạt động kinh doanh. Chuỗi cung ứng là lợi thế.',
    ),
    lines: t('Business lines', 'Các mảng kinh doanh'),
    capability: t('How the lines work together', 'Các mảng phối hợp với nhau như thế nào'),
    program: t('In development', 'Đang phát triển'),
    strategic: t(
      'Strategic projects, such as advice and investor connections for wind and solar energy projects, are exploratory and kept apart from the business lines.',
      'Các dự án chiến lược, như tư vấn và kết nối nhà đầu tư cho dự án điện gió, điện mặt trời, đang ở giai đoạn tìm hiểu và được trình bày tách biệt với các mảng kinh doanh.',
    ),
    strategicLink: t('Strategic projects', 'Dự án chiến lược'),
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
    cargoEyebrow: t('LOGISTICS SERVICES · PROGRAM IN DEVELOPMENT', 'DỊCH VỤ LOGISTICS · CHƯƠNG TRÌNH ĐANG PHÁT TRIỂN'),
    scope: t('What it covers', 'Phạm vi'),
    whoDoesWhat: t('Who does what', 'Ai thực hiện việc gì'),
    hmv: t('By HMV', 'HMV trực tiếp thực hiện'),
    ecosystem: t('Through the HMV ecosystem', 'Qua hệ sinh thái HMV'),
    partner: t('With independent partners', 'Cùng đối tác độc lập'),
    // More than one legal entity can take part: three roles told apart, none implied to be HMV, no process claimed as done.
    ecosystemNote: t(
      'Services of the HMV ecosystem can involve more than one legal entity. The contracting party, the invoicing party and the operating service provider of a service may differ: each is to be identified in the commercial documents of that service.',
      'Dịch vụ trong hệ sinh thái HMV có thể có nhiều pháp nhân tham gia. Bên ký hợp đồng, bên xuất hóa đơn và đơn vị vận hành dịch vụ có thể khác nhau: từng bên cần được xác định trong chứng từ thương mại của dịch vụ đó.',
    ),
    proposed: t('In development', 'Đang phát triển'),
    corridors: t('Trade corridors', 'Hành lang thương mại'),
    lines: t('Business lines', 'Mảng kinh doanh'),
    products: t('Agricultural products', 'Sản phẩm nông sản'),
    related: t('Related pages', 'Trang liên quan'),
    goods: t('What moves on this corridor', 'Hàng hóa trên hành lang'),
    audience: t('Who it serves', 'Đối tượng'),
    more: t('Learn more', 'Tìm hiểu thêm'),
    program: t('Program', 'Chương trình'),
    yes: t('Works on this corridor', 'Hoạt động trên hành lang này'),
    no: t('Not on this corridor', 'Không hoạt động trên hành lang này'),
    deskTitle: t('Start with what you need', 'Bắt đầu từ nhu cầu của bạn'),
    deskText: t(
      'Agricultural products, a sourcing request for another product, or a shipment: each request goes to the team that handles it.',
      'Nông sản, yêu cầu tìm nguồn cho sản phẩm khác, hay một lô hàng: mỗi yêu cầu được chuyển đến bộ phận phụ trách.',
    ),
  },
  intents: INTENTS,
};

const byId = (list, copy) => list.map(entry => ({ ...entry, ...copy.find(c => c.id === entry.id) }));

/** The pages' copy in `lang`, on the architecture: the lines, the capability, the cargo program, the corridors, the labels. */
export const ecosystem = lang => {
  const copy = resolve({ ...OVERVIEW, lines: LINES, supplyChain: SUPPLY_CHAIN, commerceCargo: COMMERCE_CARGO, corridors: CORRIDORS }, lang);
  const arch = architecture(lang);
  return {
    ...copy,
    lines: byId(arch.lines, copy.lines),
    supplyChain: { ...arch.supplyChain, ...copy.supplyChain },
    commerceCargo: { ...arch.commerceCargo, ...copy.commerceCargo },
    corridors: byId(arch.corridors, copy.corridors),
  };
};
