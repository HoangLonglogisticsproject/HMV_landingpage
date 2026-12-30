// HMV Global Sourcing (/trade-solutions): global sourcing and B2B trade support across product groups; HMV Global AgriTrade keeps the
// agricultural catalogue. The process states what HMV does, what the buyer brings and the intended output of each step,
// never a guaranteed one. HMV's commercial role and contractual responsibility are set for each trade; no price, margin,
// negotiation tactic, client, supplier or office abroad is stated.
import { CTA, CUSTOMS, REQUIREMENTS, item, link, point, t } from './copy.js';

/** A step of the trade: what HMV does, what the buyer brings, the intended output. */
const step = (title, hmv, buyer, output) => ({ title, hmv, buyer, output });

export const SOURCING = {
  id: 'sourcing',
  statement: t('Global sourcing and B2B trade support, across product groups', 'Tìm nguồn hàng toàn cầu và hỗ trợ giao dịch B2B đa ngành'),
  lead: t(
    'For businesses that buy internationally. Send a requirement for any B2B product group: HMV Global Sourcing reviews it, approaches suitable suppliers, negotiates the terms, then coordinates the contract, the documents and the delivery.',
    'Dành cho doanh nghiệp mua hàng quốc tế. Hãy gửi yêu cầu cho bất kỳ nhóm hàng B2B nào: HMV Global Sourcing xem xét, tiếp cận nhà cung cấp phù hợp, đàm phán điều kiện, rồi điều phối hợp đồng, chứng từ và giao hàng.',
  ),
  audience: {
    title: t('Who asks us to source', 'Ai cần HMV tìm nguồn hàng'),
    items: [
      point(t('Importers and distributors', 'Nhà nhập khẩu và phân phối'), t(
        'Looking for a supplier, a second source or a product they do not carry yet.',
        'Cần nhà cung cấp mới, nguồn thứ hai hoặc một mặt hàng chưa kinh doanh.',
      )),
      point(t('Manufacturers', 'Nhà sản xuất'), t(
        'Raw materials, ingredients, packaging and supplies bought against a specification.',
        'Nguyên liệu, phụ liệu, bao bì và vật tư mua theo quy cách.',
      )),
      point(t('Trading companies', 'Công ty thương mại'), t(
        'A partner in Vietnam for supplier contact, documents and follow-up on an order.',
        'Một đối tác tại Việt Nam để làm việc với nhà cung cấp, lo chứng từ và theo dõi đơn hàng.',
      )),
      point(t('Procurement teams without a local office', 'Bộ phận mua hàng chưa có văn phòng tại chỗ'), t(
        'Someone to speak with suppliers, compare offers and keep an order moving.',
        'Người thay mặt trao đổi với nhà cung cấp, so sánh chào hàng và theo sát đơn hàng.',
      )),
    ],
  },
  problems: {
    title: t('What makes buying abroad hard', 'Điều gì khiến việc mua hàng quốc tế khó khăn'),
    items: [
      point(t('The offers cannot be compared', 'Các báo giá không so sánh được'), t(
        'Every supplier is asked for the same basis: specification, Incoterms rule, payment, lead time and validity.',
        'Mọi nhà cung cấp được yêu cầu báo trên cùng một cơ sở: quy cách, điều kiện Incoterms, thanh toán, thời gian giao và hiệu lực.',
      )),
      point(t('A supplier is hard to check from afar', 'Khó kiểm tra nhà cung cấp từ xa'), t(
        'We review what a supplier provides and arrange an independent inspection when you want one.',
        'Chúng tôi rà soát thông tin nhà cung cấp đưa ra và bố trí giám định độc lập khi bạn cần.',
      )),
      point(t('Talks stall over language and terms', 'Đàm phán bế tắc vì ngôn ngữ và điều kiện'), t(
        'We negotiate directly, including in Mandarin Chinese, and write down what each side accepts.',
        'Chúng tôi đàm phán trực tiếp, kể cả bằng tiếng Trung, và ghi lại những gì hai bên chấp thuận.',
      )),
      { ...point(t('Purchase, papers and shipping sit with different companies', 'Mua hàng, chứng từ, vận chuyển nằm ở ba nơi'), t(
        'One coordinator follows the order from the request to delivery; who does what is set in the proposal.',
        'Một đầu mối theo đơn hàng từ khi nhận yêu cầu đến khi giao; ai làm việc gì được ghi rõ trong đề xuất.',
      )), link: link('/supply-chain', t('How HMV coordinates the supply chain', 'Cách HMV điều phối chuỗi cung ứng')) },
    ],
  },
  categories: {
    title: t('Product groups you can ask for', 'Nhóm hàng bạn có thể gửi yêu cầu'),
    text: t(
      'Sourcing is not limited to agriculture. Each request is reviewed first; nothing is confirmed until HMV makes a proposal.',
      'Việc tìm nguồn không giới hạn trong nông sản. Mỗi yêu cầu được xem xét trước; chưa có cam kết nào cho đến khi HMV đưa ra đề xuất.',
    ),
    agri: t(
      'Buying fruit, spices, cashew or cassava from Vietnam? Those products have specifications and a quotation form of their own.',
      'Bạn mua trái cây, gia vị, hạt điều hoặc sắn Việt Nam? Các sản phẩm này đã có thông số và biểu mẫu báo giá riêng.',
    ),
    link: link('/ecosystem/agri-trade/products', t('See the HMV Global AgriTrade catalogue', 'Xem danh mục HMV Global AgriTrade')),
  },
  scope: {
    title: t('What HMV Global Sourcing does', 'HMV Global Sourcing làm những gì'),
    text: t('Each part of the work with who performs it.', 'Từng phần việc cùng đơn vị thực hiện.'),
    items: [
      item('hmv', t('Supplier search on request', 'Tìm nhà cung cấp theo yêu cầu'), t(
        'Your requirement is assessed and matched with suitable suppliers, with HMV as the single commercial contact.',
        'Yêu cầu của bạn được đánh giá và kết nối với nhà cung cấp phù hợp, HMV là đầu mối thương mại duy nhất.',
      )),
      item('hmv', t('Negotiation & contract coordination', 'Đàm phán & điều phối hợp đồng'), t(
        'Commercial terms negotiated with suppliers, including in Chinese, and the contract coordinated between the parties.',
        'Điều kiện thương mại được đàm phán với nhà cung cấp, kể cả bằng tiếng Trung, và hợp đồng được điều phối giữa các bên.',
      )),
      REQUIREMENTS,
      item('hmv', t('Trade documentation', 'Chứng từ thương mại'), t(
        'Commercial invoice, packing list and certificate of origin prepared and checked against your requirements.',
        'Hóa đơn thương mại, phiếu đóng gói và C/O được chuẩn bị và đối chiếu với yêu cầu của bạn.',
      )),
      CUSTOMS,
      item('partner', t('Suppliers & inspection', 'Nhà cung cấp & giám định'), t(
        'Producers, processors and inspection or testing laboratories are independent parties, confirmed for each transaction.',
        'Nhà sản xuất, cơ sở chế biến và đơn vị giám định, kiểm nghiệm là các bên độc lập, được xác nhận theo từng giao dịch.',
      )),
    ],
  },
  process: {
    title: t('How we organise a trade', 'Cách HMV tổ chức một giao dịch'),
    text: t(
      'From your requirement to a lasting supply relationship. The scope of each step is agreed in the proposal; not every trade goes through every step.',
      'Từ yêu cầu của doanh nghiệp đến quan hệ cung ứng lâu dài. Phạm vi từng bước được thống nhất trong đề xuất; không phải giao dịch nào cũng qua đủ các bước.',
    ),
    labels: { hmv: t('HMV', 'HMV'), buyer: t('You', 'Bạn'), output: t('Intended result', 'Kết quả dự kiến') },
    steps: [
      step(t('Understand the requirement', 'Hiểu yêu cầu'),
        t('Clarifies the use, specification, quantity, destination, timing and what matters most.', 'Làm rõ mục đích sử dụng, quy cách, số lượng, nơi đến, lịch giao và điều quan trọng nhất.'),
        t('Intended use, specification and target schedule.', 'Mục đích sử dụng, quy cách và lịch dự kiến.'),
        t('A written requirement brief.', 'Bản tóm tắt yêu cầu bằng văn bản.')),
      step(t('Find and compare suppliers', 'Tìm và so sánh nhà cung cấp'),
        t('Assesses available supply against your specification, origin, quantity and timing.', 'Đánh giá nguồn hàng theo quy cách, xuất xứ, số lượng và thời gian.'),
        t('Priorities, and any origin or certification requirement.', 'Các ưu tiên, và yêu cầu về xuất xứ hoặc chứng nhận nếu có.'),
        t('Offers on one comparable basis.', 'Các chào hàng trên cùng một cơ sở.')),
      step(t('Agree the quality basis', 'Thống nhất cơ sở chất lượng'),
        t('Proposes the parameters, sampling point, test method, tolerances and supporting documents.', 'Đề xuất chỉ tiêu, nơi lấy mẫu, phương pháp thử, dung sai và hồ sơ kèm theo.'),
        t('Agreement on the quality basis and which result prevails.', 'Thống nhất cơ sở chất lượng và kết quả nào được ưu tiên.'),
        t('An agreed quality basis and, where relevant, a sample.', 'Cơ sở chất lượng đã thống nhất và mẫu, khi phù hợp.')),
      step(t('Negotiate the terms', 'Đàm phán điều kiện'),
        t('Negotiates price, quantity, schedule, payment, the Incoterms rule and how deviations are handled.', 'Đàm phán giá, số lượng, lịch giao, thanh toán, điều kiện Incoterms và cách xử lý sai lệch.'),
        t('Commercial priorities and limits.', 'Ưu tiên và giới hạn thương mại.'),
        t('Proposed terms for both sides to accept.', 'Các điều kiện đề xuất để hai bên chấp thuận.')),
      step(t('Put it in a contract', 'Đưa vào hợp đồng'),
        t('Sets out scope, responsibilities, documents, inspection and how issues are resolved.', 'Nêu rõ phạm vi, trách nhiệm, chứng từ, giám định và cách xử lý phát sinh.'),
        t('Review with its own team and advisers.', 'Xem xét cùng đội ngũ và tư vấn của mình.'),
        t('A proposal and a draft agreement for review.', 'Đề xuất và dự thảo thỏa thuận để xem xét.')),
      step(t('Coordinate the order', 'Điều phối đơn hàng'),
        t('Follows supply, documents, customs preparation and transport against the agreed milestones.', 'Theo dõi nguồn hàng, chứng từ, chuẩn bị hải quan và vận tải theo các mốc đã thống nhất.'),
        t('Shipping instructions and receiving arrangements.', 'Chỉ dẫn giao hàng và phương án nhận hàng.'),
        t('Each shipment tracked to its milestones.', 'Từng lô hàng được theo dõi theo mốc.')),
      step(t('Plan the next one', 'Lên kế hoạch lần tiếp theo'),
        t('Reviews the shipment with you and discusses the next requirement.', 'Cùng bạn đánh giá lô hàng và trao đổi nhu cầu tiếp theo.'),
        t('Feedback and expected demand.', 'Phản hồi và nhu cầu dự kiến.'),
        t('A recurring supply programme, where both sides want one.', 'Chương trình cung ứng định kỳ, khi hai bên cùng muốn.')),
    ],
  },
  chinese: {
    title: t('Direct commercial negotiation in Chinese', 'Đàm phán thương mại trực tiếp bằng tiếng Trung'),
    text: t(
      'Our team can conduct commercial discussions and negotiations directly in Mandarin Chinese, clarifying product specifications, procurement requirements, commercial terms and supply arrangements.',
      'Đội ngũ HMV có thể trao đổi và đàm phán thương mại trực tiếp bằng tiếng Trung, làm rõ quy cách sản phẩm, nhu cầu thu mua, điều kiện thương mại và phương án cung ứng.',
    ),
    // The existing Simplified Chinese procurement page (data/cassava/cassavaChina.js): no unreviewed Chinese copy.
    link: t('Chinese-language procurement page for dried cassava chips', 'Trang thu mua sắn lát khô bằng tiếng Trung'),
    photoAlt: t('HMV Global representatives in conversation beside a pile of dried cassava chips in a warehouse', 'Đại diện HMV Global trao đổi bên đống sắn lát khô trong nhà kho'),
    caption: t('On-site discussion. Photo supplied by HMV.', 'Trao đổi tại cơ sở. Ảnh do HMV cung cấp.'),
  },
  why: {
    title: t('Why businesses source with HMV', 'Vì sao doanh nghiệp tìm nguồn cùng HMV'),
    items: [
      point(t('Our role is written down first', 'Vai trò của HMV được ghi rõ từ đầu'), t(
        'HMV’s commercial role, responsibilities and scope are defined for each trade, in the proposal and the agreement, before anything is accepted.',
        'Vai trò thương mại, trách nhiệm và phạm vi của HMV được xác định cho từng giao dịch, trong đề xuất và thỏa thuận, trước khi các bên chấp thuận.',
      )),
      { ...point(t('Trade, customs and logistics in one team', 'Thương mại, hải quan, logistics trong một đội ngũ'), t(
        'The founding team’s experience covers customs, international trade, logistics and agronomy.',
        'Kinh nghiệm của đội ngũ sáng lập gồm hải quan, thương mại quốc tế, logistics và nông học.',
      )), link: link('/about', t('Meet the founding team', 'Gặp đội ngũ sáng lập')) },
      { ...point(t('You can read how we think', 'Bạn đọc được cách chúng tôi làm việc'), t(
        'What we publish about buying, contracts and shipping is open to everyone, with its sources.',
        'Những gì chúng tôi viết về mua hàng, hợp đồng và vận chuyển đều công khai, kèm nguồn.',
      )), link: link('/insights', t('Read HMV Insights', 'Đọc Góc nhìn HMV')) },
    ],
  },
  guides: {
    title: t('Guides for buyers', 'Hướng dẫn cho người mua'),
    text: t('How to compare quotations, agree a contract and choose the delivery terms.', 'Cách so sánh báo giá, thống nhất hợp đồng và chọn điều kiện giao hàng.'),
  },
  closing: {
    title: t('Tell us what you need to source', 'Cho chúng tôi biết bạn cần tìm gì'),
    text: t(
      'Describe the product, the quantity and where it is needed. HMV reviews the request and replies with what is possible.',
      'Mô tả sản phẩm, số lượng và nơi cần giao. HMV xem xét yêu cầu và phản hồi về khả năng đáp ứng.',
    ),
  },
  cta: CTA.sourcing,
};
