// The copy of HMV Global's architecture, merged by id with architecture.js (names, URLs, taglines, which brand works on
// which corridor): the four brands (brand*.js, one file each), the Our Ecosystems page, the shared capability Logistics &
// Supply Chain Coordination (/supply-chain, not a fifth brand), and the trade corridors.
//
// `delivery` of a scope item or a step says who performs it (copy.js `item`). `status: 'proposed'` marks what is in
// development (the U.S. corridor and its sourcing, HMV Global Commerce Network): shown as such, never as an established supply or
// operation. LTL (less than truckload, road) is never called CFS–CFS, an LCL mode offered only where CFS operation at both
// ends of a route is confirmed. The copy states no figure (claims need evidence) and no tariff rate: duties and
// requirements are checked per HS code when quoting.
import { resolve } from '@/data/localized.js';
import { quotePath } from '@/data/logistics/freight.js';
import { architecture } from './architecture.js';
import { AGRI_TRADE } from './brandAgriTrade.js';
import { BORDER_TRADE } from './brandBorderTrade.js';
import { COMMERCE_NETWORK } from './brandCommerceNetwork.js';
import { SOURCING } from './brandSourcing.js';
import { CTA, CUSTOMS, DESTINATION_AGENTS, WAREHOUSE_ROAD, item, link, point, t } from './copy.js';

const mode = (term, text) => ({ term, text });

// The capability the brands share, on its own page. Not a brand and not a service sold alone: each step of a transaction
// names who performs it and the brands it serves; `services` is what logistics covers, `modes` the scopes of a shipment.
const SUPPLY_CHAIN = {
  title: t('Logistics and supply chain coordination behind every HMV brand', 'Điều phối logistics và chuỗi cung ứng phía sau mọi thương hiệu HMV'),
  summary: t(
    'Sourcing, quality, documents and transport planned together, with one commercial point of contact.',
    'Nguồn hàng, chất lượng, chứng từ và vận tải được hoạch định cùng nhau, với một đầu mối thương mại.',
  ),
  lead: t(
    'This is a shared capability, not a separate brand. It connects the work of HMV Global AgriTrade, HMV Global Logistics, HMV Global Sourcing and HMV Global Commerce Network, so that the product, the papers and the shipment follow one plan.',
    'Đây là năng lực dùng chung, không phải một thương hiệu riêng. Năng lực này kết nối công việc của HMV Global AgriTrade, HMV Global Logistics, HMV Global Sourcing và HMV Global Commerce Network, để sản phẩm, chứng từ và lô hàng đi theo cùng một kế hoạch.',
  ),
  // A quotation for one shipment (views/supply-chain/Freight.jsx): the owner's lanes and handover points, confirmed on 2026-12-30. Each choice
  // opens the request with it (data/logistics/freight.js); /logistics shows the same chooser. A photograph's caption says what it shows, never that it is that port or airport.
  freight: {
    title: t('A freight quote for your shipment', 'Báo giá vận chuyển cho lô hàng của bạn'),
    text: t(
      'Choose a market or a handover point. The request form opens with that choice, and you can change it there.',
      'Chọn thị trường hoặc nơi giao nhận. Biểu mẫu báo giá mở sẵn theo lựa chọn đó và bạn đổi lại được.',
    ),
    focus: {
      badge: t('HMV’s strongest lane', 'Tuyến mạnh nhất của HMV'),
      text: t('For a quote that fits the shipment, have ready:', 'Để HMV báo giá sát với lô hàng, bạn chuẩn bị sẵn:'),
      ready: [
        t('Pickup and delivery points, with the U.S. city and ZIP code', 'Điểm nhận và điểm giao, kèm thành phố và mã ZIP tại Hoa Kỳ'),
        t('The goods, and their HS code if you have it', 'Mặt hàng, kèm mã HS nếu đã có'),
        t('Packages, weight and volume, or the container type', 'Số kiện, trọng lượng và thể tích, hoặc loại container'),
        t('When the goods are ready and the delivery terms (Incoterms)', 'Thời điểm hàng sẵn sàng và điều kiện giao hàng (Incoterms)'),
      ],
      cta: t('Get a U.S. quote', 'Báo giá tuyến Hoa Kỳ'),
    },
    markets: t('Other markets', 'Các thị trường khác'),
    hubs: [
      {
        need: 'sea',
        ...point(t('Cat Lai and the Cat Lai – Dong Nai ports', 'Cảng Cát Lái và khu vực Cát Lái – Đồng Nai'), t(
          'Ocean cargo received and handed over at Cat Lai port and the port clusters of the Cat Lai – Dong Nai area.',
          'Giao nhận hàng đường biển tại cảng Cát Lái và các cụm cảng khu vực Cát Lái – Đồng Nai.',
        )),
        caption: t('Container handling at the depot', 'Xếp dỡ container tại bãi depot'),
        cta: t('Quote ocean freight', 'Báo giá đường biển'),
      },
      {
        need: 'air',
        ...point(t('Air cargo through Tan Son Nhat', 'Hàng không qua Tân Sơn Nhất'), t(
          'Air cargo received and handed over at Tan Son Nhat airport in Ho Chi Minh City.',
          'Giao nhận hàng không tại sân bay Tân Sơn Nhất, TP. Hồ Chí Minh.',
        )),
        caption: t('Export cargo palletised and ready for dispatch', 'Hàng xuất khẩu đã đóng pallet, sẵn sàng xuất đi'),
        cta: t('Quote air freight', 'Báo giá hàng không'),
      },
      {
        need: 'transit',
        ...point(t('Transit through Vietnam–Cambodia border gates', 'Quá cảnh qua cửa khẩu Việt Nam – Campuchia'), t(
          'Goods that cross Vietnam on their way to or from Cambodia, through the border gates between the two countries, with Tay Ninh as the main point. HMV Global Logistics handles these requests.',
          'Hàng đi qua Việt Nam để đến hoặc rời Campuchia, qua các cửa khẩu giữa hai nước, trọng điểm tại Tây Ninh. HMV Global Logistics phụ trách yêu cầu này.',
        )),
        caption: t('Mobile X-ray container scanning during customs inspection', 'Soi chiếu container bằng máy X-quang di động khi kiểm hóa'),
        cta: t('Quote transit cargo', 'Báo giá quá cảnh'),
      },
    ],
    note: t(
      'Each shipment is reviewed for its goods, documents and handover points. The mode, the schedule, the cost and the scope are confirmed in the quote: not every mode is available for every market.',
      'HMV xem xét từng lô về mặt hàng, hồ sơ và nơi giao nhận. Phương thức, lịch, chi phí và phạm vi được xác nhận trong báo giá: không phải thị trường nào cũng có đủ các phương thức.',
    ),
  },
  stepsTitle: t('What is coordinated in a transaction', 'Những gì được điều phối trong một giao dịch'),
  steps: [
    { ...item('hmv', t('Sourcing & suppliers', 'Nguồn hàng & nhà cung cấp'), t(
      'Supply matched to the buyer’s specification: from the HMV Global AgriTrade catalogue, or sourced on request.',
      'Nguồn hàng theo quy cách của người mua: từ danh mục HMV Global AgriTrade, hoặc tìm nguồn theo yêu cầu.',
    )), brands: ['agri-trade', 'sourcing'] },
    { ...item('hmv', t('Quality & specification', 'Chất lượng & quy cách'), t(
      'Grades, sampling and testing agreed before any commitment; analyses are made by independent laboratories when the buyer or the market requires them.',
      'Phân hạng, lấy mẫu và kiểm nghiệm được thống nhất trước mọi cam kết; phân tích do phòng thí nghiệm độc lập thực hiện khi người mua hoặc thị trường yêu cầu.',
    )), brands: ['agri-trade', 'sourcing'] },
    { ...item('hmv', t('Documents & compliance', 'Chứng từ & tuân thủ'), t(
      'Commercial documents prepared and import requirements reviewed for each product; customs declarations are lodged by the party licensed to do so.',
      'Chứng từ thương mại được chuẩn bị và yêu cầu nhập khẩu được rà soát cho từng sản phẩm; việc khai báo hải quan do đơn vị có chức năng thực hiện.',
    )), brands: ['border-trade', 'sourcing'] },
    { ...item('ecosystem', t('Transport & handovers', 'Vận tải & bàn giao'), t(
      'Consolidation, transport and handovers arranged for each shipment, with independent carriers for sea and air legs.',
      'Gom hàng, vận tải và bàn giao được bố trí theo từng lô hàng, với các hãng vận chuyển độc lập cho chặng biển và hàng không.',
    )), brands: ['border-trade', 'commerce-network'] },
    { ...item('hmv', t('One commercial point of contact', 'Một đầu mối thương mại'), t(
      'One team follows the transaction from the request to delivery; the responsibilities of each party are set in each contract.',
      'Một đội ngũ theo dõi giao dịch từ khi nhận yêu cầu đến khi giao hàng; trách nhiệm của từng bên được xác định trong từng hợp đồng.',
    )), brands: ['agri-trade', 'border-trade', 'sourcing', 'commerce-network'] },
  ],
  // How it differs from a distributor or a forwarder: the product and the trade on one side, the shipment on the other, one contact for both.
  difference: t(
    'A distributor sells what it holds; a forwarder moves what others sold. HMV works on both sides of a transaction, the product and its trade terms, and the documents and shipment, through one point of contact.',
    'Nhà phân phối bán hàng mình có; đơn vị giao nhận vận chuyển hàng người khác đã bán. HMV làm việc ở cả hai phía của giao dịch, sản phẩm và điều kiện thương mại, chứng từ và lô hàng, qua một đầu mối.',
  ),
  scope: {
    title: t('What logistics coordination covers', 'Điều phối logistics gồm những gì'),
    text: t('Arranged and quoted for each shipment, with who performs each part.', 'Bố trí và báo giá theo từng lô hàng, nêu rõ đơn vị thực hiện từng phần.'),
    items: [
      item('hmv', t('Shipment coordination', 'Điều phối lô hàng'), t(
        'The route, handovers and documents of a shipment planned together, with one point of contact from pickup to delivery.',
        'Tuyến, các điểm bàn giao và chứng từ của lô hàng được hoạch định cùng nhau, một đầu mối từ lúc nhận đến lúc giao.',
      )),
      item('hmv', t('Trade cost planning', 'Dự trù chi phí thương mại'), t(
        'Delivery terms, applicable charges and shipment requirements discussed before commercial commitments are made.',
        'Điều kiện giao hàng, các khoản phí liên quan và yêu cầu lô hàng được trao đổi trước khi thống nhất cam kết thương mại.',
      )),
      CUSTOMS,
      item('ecosystem', t('Port & inland handovers', 'Bàn giao tại cảng & nội địa'), t(
        'Handovers between the parties, from port release planning to inland delivery, within the agreed scope.',
        'Các điểm bàn giao giữa các bên, từ kế hoạch nhận hàng tại cảng đến giao nhận nội địa, theo phạm vi thống nhất.',
      )),
      WAREHOUSE_ROAD,
      item('partner', t('Sea & air freight', 'Vận tải biển & hàng không'), t(
        'Sea and air legs booked with shipping lines, airlines and their agents, which are independent carriers.',
        'Chặng biển và hàng không được đặt với hãng tàu, hãng hàng không và đại lý của họ, là các đơn vị vận chuyển độc lập.',
      )),
      DESTINATION_AGENTS,
    ],
  },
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
    // Three requests customers take for one another, each with the way to ask for it.
    alike: {
      title: t('Transit, shared truck or shared container?', 'Quá cảnh, ghép xe hay ghép container?'),
      items: [
        {
          ...mode(t('Transit', 'Hàng quá cảnh'), t(
            'The goods cross Vietnam under a transit procedure on their way to another country. They are not imported into Vietnam.',
            'Hàng đi qua Việt Nam theo thủ tục quá cảnh để tới một nước khác, không nhập khẩu vào Việt Nam.',
          )),
          link: link(quotePath({ need: 'transit', from: 'supply_chain' }), t('Quote transit cargo', 'Báo giá quá cảnh')),
        },
        {
          ...mode(t('Shared truck (LTL)', 'Ghép xe đường bộ (LTL)'), t(
            'Goods traded between Vietnam and Cambodia that do not fill a truck travel by road with other shippers’ goods.',
            'Hàng mua bán giữa Việt Nam và Campuchia, chưa đủ một xe, đi đường bộ cùng hàng của chủ khác.',
          )),
          link: link('/logistics/vietnam-cambodia-consolidation#route-assessment', t('Request a route assessment', 'Yêu cầu đánh giá tuyến')),
        },
        {
          ...mode(t('Shared container (LCL, CFS–CFS)', 'Ghép container đường biển (LCL, CFS–CFS)'), t(
            'Ocean cargo that does not fill a container is consolidated at the origin CFS and split at the destination CFS.',
            'Hàng đường biển chưa đủ một container, gom tại kho CFS đầu xuất và tách tại kho CFS đầu nhập.',
          )),
          link: link(quotePath({ need: 'sea', from: 'supply_chain' }), t('Quote ocean freight', 'Báo giá đường biển')),
        },
      ],
    },
    note: t(
      'LTL (less than truckload) is road consolidation, as between Vietnam and Cambodia, and is not a CFS–CFS service. CFS–CFS is offered only where CFS operation at both ends of the route is confirmed.',
      'LTL (hàng lẻ ghép xe tải) là ghép hàng bằng đường bộ, như tuyến Việt Nam – Campuchia, và không phải dịch vụ CFS–CFS. CFS–CFS chỉ được cung cấp khi khả năng khai thác CFS tại hai đầu tuyến được xác nhận.',
    ),
  },
  packaging: {
    title: t('Export packing, in pictures', 'Đóng gói xuất khẩu qua hình ảnh'),
    text: t(
      'How goods are wrapped, palletised and loaded before they leave: photographs of real packing and handling work.',
      'Hàng được bọc, xếp pallet và chất lên xe trước khi rời kho như thế nào: ảnh chụp công việc đóng gói, xếp dỡ thực tế.',
    ),
    photoAlt: t('Film-wrapped pallets of cartons on a warehouse floor', 'Các pallet thùng carton bọc màng trên sàn kho'),
    link: link('/packaging-logistics', t('Packaging and handling', 'Đóng gói và xếp dỡ')),
  },
  guides: {
    title: t('Guides on ports, charges and delivery terms', 'Hướng dẫn về cảng, chi phí và điều kiện giao hàng'),
    text: t('Written for importers and buyers, with their sources.', 'Viết cho nhà nhập khẩu và người mua, kèm nguồn tham khảo.'),
  },
  closing: {
    title: t('Planning a shipment?', 'Bạn đang chuẩn bị một lô hàng?'),
    text: t(
      'Send a general logistics inquiry. Scope, timing and costs are confirmed against your requirements and the rules that apply.',
      'Gửi yêu cầu logistics tổng quát. Phạm vi, thời gian và chi phí được xác nhận theo yêu cầu thực tế và quy định áp dụng.',
    ),
  },
  cta: { ...CTA.logistics, to: quotePath({ from: 'supply_chain' }) },
};

const CORRIDORS = [
  {
    id: 'us-vietnam',
    // Proposed: no U.S. supply source is established, and the import rules stay to be validated per HS code.
    status: 'proposed',
    title: t('U.S. – Vietnam trade corridor', 'Hành lang thương mại Hoa Kỳ – Việt Nam'),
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
    // Freight on this route is a service in operation, and no part of what is in development.
    related: [link('/logistics#freight', t('Freight on the U.S. lane: ask for a quote', 'Vận chuyển hàng tuyến Mỹ: yêu cầu báo giá'))],
    // No call to action: HMV does not take U.S. sourcing requests through the site yet, so the page says so instead.
    notice: t(
      'This corridor is in development: HMV does not yet take U.S. sourcing requests through this website. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed.',
      'Hành lang này đang trong giai đoạn phát triển: HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch.',
    ),
  },
  {
    id: 'vietnam-cambodia-global',
    title: t('Vietnam & Cambodia – Global trade corridor', 'Hành lang thương mại Việt Nam & Campuchia – Toàn cầu'),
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
    // The corridor's goods are the catalogue's Vietnamese and Cambodian products: the Trade Desk's catalogue path. The label
    // says which supply it is for, so the U.S. sourcing in development is not read as one it takes.
    closing: {
      title: t('Buying from Vietnam or Cambodia?', 'Bạn mua nông sản từ Việt Nam hoặc Campuchia?'),
      text: t(
        'Send the product, the quantity and the destination. HMV confirms what can be supplied before quoting.',
        'Gửi sản phẩm, số lượng và nơi đến. HMV xác nhận khả năng cung ứng trước khi báo giá.',
      ),
    },
    cta: { ...CTA.agri, label: t('Request Vietnam & Cambodia agricultural supply', 'Gửi yêu cầu nguồn nông sản Việt Nam & Campuchia') },
  },
  {
    id: 'vietnam-cambodia',
    title: t('Vietnam – Cambodia trade corridor', 'Hành lang thương mại Việt Nam – Campuchia'),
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
    closing: {
      title: t('Goods to move between Vietnam and Cambodia?', 'Bạn cần chuyển hàng giữa Việt Nam và Campuchia?'),
      text: t(
        'Send the pickup point, the destination and the cargo. HMV assesses the route for that shipment.',
        'Gửi điểm nhận, điểm giao và mô tả hàng hóa. HMV đánh giá tuyến cho lô hàng đó.',
      ),
    },
    cta: CTA.border,
  },
];

// The Our Ecosystems page (/ecosystem): who HMV Global is, how the brands act together, its role in a trade, the shared
// capability, the network and how partners take part. The brands' own offers stay on their pages.
const ECOSYSTEM_PAGE = {
  title: t('One parent brand, four specialised brands', 'Một thương hiệu mẹ, bốn thương hiệu chuyên môn'),
  lead: t(
    'HMV Global is the parent brand of a B2B ecosystem for international trade. Each of its four brands solves one kind of business need, and all four work through the same trade, sourcing and supply chain coordination.',
    'HMV Global là thương hiệu mẹ của một hệ sinh thái B2B phục vụ thương mại quốc tế. Mỗi thương hiệu giải quyết một nhóm nhu cầu kinh doanh, và cả bốn cùng vận hành trên một năng lực chung về thương mại, tổ chức nguồn cung và điều phối chuỗi cung ứng.',
  ),
  diagram: t('HMV Global at the centre of its four brands', 'HMV Global ở trung tâm bốn thương hiệu'),
  who: {
    title: t('Who HMV Global is', 'HMV Global là ai'),
    paragraphs: [
      t(
        'An international order passes through many hands: the grower or factory, the processor, the seller, the customs file, the truck and the vessel. HMV Global’s work is to organise those links so that a buyer or a partner deals with one plan and one contact.',
        'Một đơn hàng quốc tế đi qua nhiều khâu: vùng trồng hoặc nhà máy, cơ sở chế biến, bên bán, hồ sơ hải quan, xe tải và tàu biển. Việc của HMV Global là tổ chức các mắt xích đó, để người mua hoặc đối tác làm việc theo một kế hoạch và một đầu mối.',
      ),
      t(
        'That is why HMV is neither only a trading company nor only a forwarder. It is based in Vietnam and works from the product and its terms through to the papers and the delivery.',
        'Vì vậy HMV không chỉ là công ty thương mại, cũng không chỉ là đơn vị giao nhận. Đặt tại Việt Nam, HMV làm việc từ sản phẩm và điều kiện mua bán cho đến chứng từ và giao hàng.',
      ),
    ],
    direction: {
      title: t('Where we are heading', 'Định hướng dài hạn'),
      text: t(
        'We intend to connect and coordinate trade with more data, more technology and more partners. This is a direction we are working towards, not a service on offer today.',
        'Chúng tôi hướng tới kết nối và điều phối thương mại bằng nhiều dữ liệu, công nghệ và đối tác hơn. Đây là định hướng đang theo đuổi, không phải dịch vụ đang cung cấp.',
      ),
    },
  },
  together: {
    title: t('How the brands work together', 'Các thương hiệu phối hợp ra sao'),
    text: t(
      'Most requests start with one brand and call on another. Three typical requests, given as examples and not as customer references:',
      'Phần lớn yêu cầu bắt đầu ở một thương hiệu và cần thêm một thương hiệu khác. Ba tình huống điển hình, nêu làm ví dụ chứ không phải khách hàng cụ thể:',
    ),
    need: t('The request', 'Yêu cầu'),
    items: [
      {
        need: t('A plant abroad buys dried cassava chips every month', 'Một nhà máy nước ngoài mua sắn lát khô hằng tháng'),
        parts: [
          { brand: 'agri-trade', text: t('agrees the specification and organises the supply and the contract.', 'thống nhất quy cách, tổ chức nguồn hàng và hợp đồng.') },
          { brand: 'supply-chain', text: t('plans loading, documents and freight for each shipment.', 'lên kế hoạch đóng hàng, chứng từ và vận tải cho từng lô.') },
        ],
      },
      {
        need: t('A distributor in Cambodia buys from several factories in Vietnam', 'Một nhà phân phối tại Campuchia mua hàng từ nhiều nhà máy Việt Nam'),
        parts: [
          { brand: 'sourcing', text: t('finds the suppliers and brings their terms onto one basis.', 'tìm nhà cung cấp và đưa điều kiện của họ về cùng một cơ sở.') },
          { brand: 'border-trade', text: t('prepares the customs file and consolidates the orders onto one truck.', 'chuẩn bị hồ sơ hải quan và ghép các đơn hàng lên một xe.') },
        ],
      },
      {
        need: t('A fulfillment company wants new products and a cheaper lane for repeat orders', 'Một doanh nghiệp fulfillment cần sản phẩm mới và tuyến rẻ hơn cho đơn hàng lặp lại'),
        status: 'proposed',
        parts: [
          { brand: 'commerce-network', text: t('assesses the recurring volumes and proposes the partners’ roles.', 'đánh giá sản lượng lặp lại và đề xuất vai trò của các đối tác.') },
          { brand: 'sourcing', text: t('looks for suppliers for the products its sellers ask for.', 'tìm nhà cung cấp cho các sản phẩm mà seller cần.') },
        ],
      },
    ],
  },
  role: {
    title: t('HMV’s role in a trade', 'Vai trò của HMV trong giao dịch'),
    paragraphs: [
      t(
        'HMV’s commercial role, contractual responsibilities and scope of execution are defined for each trade, in the individual proposal and agreement.',
        'Vai trò thương mại, trách nhiệm hợp đồng và phạm vi thực hiện của HMV được xác định cho từng giao dịch, trong đề xuất và thỏa thuận cụ thể.',
      ),
      t(
        'Depending on the trade, that scope can cover supply, commercial negotiation, contract coordination, documentation and logistics. It is written down before anything is agreed, so both sides know who is responsible for what.',
        'Tùy giao dịch, phạm vi này có thể gồm nguồn cung, đàm phán thương mại, điều phối hợp đồng, chứng từ và logistics, và được ghi rõ trước khi hai bên thống nhất để mỗi bên biết mình chịu trách nhiệm phần nào.',
      ),
    ],
  },
  capability: t('Supply chain capabilities the brands share', 'Năng lực chuỗi cung ứng dùng chung'),
  network: {
    title: t('Global network and partnership model', 'Mạng lưới toàn cầu và mô hình hợp tác'),
    text: t(
      'HMV works along three trade corridors and with independent partners. Each partner keeps its own name, licence and responsibility.',
      'HMV hoạt động theo ba hành lang thương mại và cùng các đối tác độc lập. Mỗi đối tác giữ tên gọi, giấy phép và trách nhiệm của mình.',
    ),
    partners: [
      point(t('Growers, processors and manufacturers', 'Nhà vườn, cơ sở chế biến và nhà sản xuất'), t('Supply goods against a specification agreed for each order.', 'Cung ứng hàng theo quy cách được thống nhất cho từng đơn hàng.')),
      point(t('Importers, distributors and industrial buyers', 'Nhà nhập khẩu, phân phối và người mua công nghiệp'), t('Buy through one contact, once or on a recurring programme.', 'Mua hàng qua một đầu mối, theo từng lần hoặc chương trình định kỳ.')),
      point(t('Carriers, customs and destination agents', 'Đơn vị vận chuyển, hải quan và đại lý điểm đến'), t('Carry out the physical and customs steps they are licensed for.', 'Thực hiện các khâu vận chuyển, hải quan trong phạm vi được cấp phép.')),
      point(t('Fulfillment and e-commerce service companies', 'Doanh nghiệp fulfillment và dịch vụ thương mại điện tử'), t('Join HMV Global Commerce Network, which is in development.', 'Tham gia HMV Global Commerce Network, đang trong giai đoạn phát triển.')),
    ],
  },
  strategic: t(
    'Strategic projects, such as advice and investor connections for wind and solar energy projects, are exploratory and kept apart from the four brands.',
    'Các dự án chiến lược, như tư vấn và kết nối nhà đầu tư cho dự án điện gió, điện mặt trời, đang ở giai đoạn tìm hiểu và được trình bày tách biệt với bốn thương hiệu.',
  ),
  strategicLink: t('Strategic projects', 'Dự án chiến lược'),
};

const COPY = {
  ecosystemPage: ECOSYSTEM_PAGE,
  corridorsPage: {
    title: t('Three trade corridors', 'Ba hành lang thương mại'),
    lead: t(
      'HMV organises its trade along three corridors. Each brings together the goods, the buyers and suppliers, and the HMV brands that work on that route.',
      'HMV tổ chức hoạt động thương mại theo ba hành lang. Mỗi hành lang tập hợp hàng hóa, người mua, nhà cung cấp và các thương hiệu HMV hoạt động trên tuyến đó.',
    ),
    matrix: t('Brands by corridor', 'Thương hiệu theo hành lang'),
  },
  labels: {
    ecosystems: t('Our Ecosystems', 'Hệ sinh thái'),
    network: t('Global Network', 'Mạng lưới toàn cầu'),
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
    brands: t('HMV brands on this corridor', 'Thương hiệu HMV trên hành lang này'),
    related: t('Related pages', 'Trang liên quan'),
    goods: t('What moves on this corridor', 'Hàng hóa trên hành lang'),
    audience: t('Who it serves', 'Đối tượng'),
    more: t('Learn more', 'Tìm hiểu thêm'),
    desk: t('Ask HMV Trade Desk', 'Trao đổi với HMV Trade Desk'),
    yes: t('Works on this corridor', 'Hoạt động trên hành lang này'),
    no: t('Not on this corridor', 'Không hoạt động trên hành lang này'),
    deskTitle: t('Tell us which need is yours', 'Cho chúng tôi biết nhu cầu của bạn'),
    deskText: t(
      'Agricultural products, a shipment across the Vietnam–Cambodia border, a product to source or a fulfillment partnership: each request goes to the team that handles it.',
      'Nông sản, lô hàng qua biên giới Việt Nam – Campuchia, sản phẩm cần tìm nguồn hay hợp tác fulfillment: mỗi yêu cầu được chuyển đến đúng bộ phận phụ trách.',
    ),
  },
  // One call to action per brand, in the brands' order.
  intents: [CTA.agri, BORDER_TRADE.cta, CTA.sourcing, CTA.commerce],
  brands: [AGRI_TRADE, BORDER_TRADE, SOURCING, COMMERCE_NETWORK],
  supplyChain: SUPPLY_CHAIN,
  corridors: CORRIDORS,
};

const byId = (list, copy) => list.map(entry => ({ ...entry, ...copy.find(c => c.id === entry.id) }));

/** The pages' copy in `lang`, on the architecture: the brands, the shared capability, the corridors, the labels. */
export const ecosystem = lang => {
  const copy = resolve(COPY, lang);
  const arch = architecture(lang);
  return {
    ...copy,
    brands: byId(arch.brands, copy.brands),
    supplyChain: { ...arch.supplyChain, ...copy.supplyChain },
    corridors: byId(arch.corridors, copy.corridors),
  };
};
