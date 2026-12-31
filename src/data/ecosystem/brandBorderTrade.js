// HMV Global Logistics (/logistics): international freight with a focus on the U.S. market, then its speciality, customs, transit and road LTL
// consolidation between Vietnam and Cambodia. The markets and handover places are data/logistics/freight.js's, the chooser's copy ecosystem.js's.
// HMV organises and prepares; a declaration is always lodged by the party licensed to do so, and no licence, customs-agent status, vehicle,
// warehouse or transit time is claimed. LTL (less than truckload, road) is never called CFS–CFS. Its consolidation service
// has its own page (/logistics/vietnam-cambodia-consolidation, data/logistics/vnCambodiaConsolidation.js). The id is the brand's code since
// before its name (2026-12-31): it stays.
import { quotePath } from '@/data/logistics/freight.js';
import { CTA, CUSTOMS, DESTINATION_AGENTS, REQUIREMENTS, WAREHOUSE_ROAD, item, link, point, t } from './copy.js';

export const BORDER_TRADE = {
  id: 'border-trade',
  statement: t('International freight with a focus on the U.S. market', 'Vận tải quốc tế chuyên tuyến Mỹ'),
  lead: t(
    'Ocean and air freight quotes for the U.S. and six other markets. Send us the pickup and delivery points, commodity, weight and volume, and cargo ready date. By road between Vietnam and Cambodia, we arrange customs, transit and LTL consolidation.',
    'Báo giá cước đường biển và hàng không cho tuyến Mỹ và sáu thị trường khác. Bạn gửi điểm nhận, điểm giao, mặt hàng, trọng lượng, thể tích và thời điểm hàng sẵn sàng. Riêng đường bộ Việt Nam – Campuchia, HMV thu xếp hải quan, quá cảnh và gom hàng lẻ.',
  ),
  audience: {
    title: t('Who we coordinate for', 'Chúng tôi điều phối cho ai'),
    items: [
      point(t('Exporters to the U.S. and other markets', 'Doanh nghiệp xuất khẩu đi Mỹ và thị trường khác'), t(
        'Manufacturers and traders who need an ocean or air freight quote for a shipment.',
        'Nhà sản xuất và doanh nghiệp thương mại cần báo giá đường biển hoặc hàng không cho một lô hàng.',
      )),
      point(t('Buyers and sellers between Vietnam and Cambodia', 'Doanh nghiệp mua bán giữa Việt Nam và Campuchia'), t(
        'Companies that need goods cleared and delivered on the other side, or orders from several suppliers in one shipment.',
        'Doanh nghiệp cần thông quan và giao hàng ở nước bên kia, hoặc gom đơn từ nhiều nhà cung cấp vào một chuyến.',
      )),
      point(t('Factories and projects on both sides', 'Nhà máy và dự án ở hai nước'), t(
        'Materials, parts and equipment moving between sites in the two countries.',
        'Nguyên liệu, linh kiện và thiết bị di chuyển giữa các cơ sở ở hai nước.',
      )),
      point(t('Trading companies and 3PLs', 'Công ty thương mại và 3PL'), t(
        'Partners who need a coordinator for their own customers’ shipments.',
        'Đối tác cần một đơn vị điều phối cho lô hàng của khách hàng mình.',
      )),
    ],
  },
  problems: {
    title: t('Where cross-border shipments get stuck', 'Hàng qua biên giới thường vướng ở đâu'),
    items: [
      point(t('The HS code is settled at the gate', 'Đến cửa khẩu mới chốt mã HS'), t(
        'HS code, import policy, origin and permit needs are reviewed before the goods are loaded.',
        'Mã HS, chính sách mặt hàng, xuất xứ và yêu cầu giấy phép được rà soát trước khi xếp hàng.',
      )),
      point(t('Documents accepted on one side, not the other', 'Chứng từ hợp lệ bên này, vướng bên kia'), t(
        'One document set is checked against the requirements of both countries before departure.',
        'Một bộ chứng từ được đối chiếu với yêu cầu của cả hai nước trước khi xe chạy.',
      )),
      point(t('The cargo does not fill a truck', 'Lô hàng chưa đủ một xe'), t(
        'Road LTL consolidation is assessed for shipments that do not need a dedicated truck.',
        'Phương án ghép hàng đường bộ (LTL) được đánh giá cho lô hàng chưa cần xe riêng.',
      )),
      point(t('Nobody owns the handover', 'Không ai nhận trách nhiệm khâu bàn giao'), t(
        'Handover points, contacts and responsibilities are named for each shipment before it moves.',
        'Điểm bàn giao, người liên hệ và trách nhiệm từng bên được xác định cho từng lô trước khi vận chuyển.',
      )),
    ],
  },
  scope: {
    title: t('What HMV Global Logistics does', 'HMV Global Logistics làm những gì'),
    text: t('Each part of the work with who performs it, quoted for the shipment in question.', 'Từng phần việc cùng đơn vị thực hiện, báo giá theo đúng lô hàng.'),
    items: [
      item('partner', t('Ocean and air freight', 'Vận tải đường biển và hàng không'), t(
        'Full containers (FCL), less-than-container loads (LCL) and air cargo, booked with shipping lines, airlines and their agents, which are independent carriers.',
        'Nguyên container (FCL), ghép container (LCL) và hàng không, đặt với hãng tàu, hãng hàng không và đại lý của họ, là các đơn vị vận chuyển độc lập.',
      )),
      item('hmv', t('Trade documents', 'Chứng từ thương mại'), t(
        'Commercial invoice, packing list, contract terms and certificate-of-origin needs prepared and checked for each shipment.',
        'Hóa đơn thương mại, phiếu đóng gói, điều khoản hợp đồng và yêu cầu C/O được chuẩn bị và kiểm tra cho từng lô hàng.',
      )),
      REQUIREMENTS,
      item('hmv', t('Trade coordination between the two markets', 'Kết nối giao dịch giữa hai thị trường'), t(
        'One contact keeps the Vietnamese and the Cambodian party aligned on terms, documents and delivery.',
        'Một đầu mối giữ cho bên Việt Nam và bên Campuchia thống nhất về điều kiện, chứng từ và giao hàng.',
      )),
      CUSTOMS,
      item('ecosystem', t('Vietnam–Cambodia consolidation', 'Gom hàng lẻ Việt Nam – Campuchia'), t(
        'HMV arranges road-based LTL consolidation between Vietnam and Cambodia for shipments that do not require a dedicated truck. Pickup, border formalities and delivery arrangements in Cambodia are confirmed for each shipment.',
        'HMV tổ chức ghép hàng lẻ bằng đường bộ giữa Việt Nam và Campuchia, phù hợp với những lô hàng chưa đủ một xe riêng. Phương án nhận hàng, cửa khẩu, thủ tục hải quan và giao hàng tại Campuchia được xác nhận theo từng lô.',
      )),
      item('ecosystem', t('Transit through the border gates', 'Quá cảnh qua cửa khẩu'), t(
        'Transit cargo through the border gates between Vietnam and Cambodia, with Tay Ninh as the main point. The goods, the documents and the right gate are reviewed for each shipment.',
        'Hàng quá cảnh qua các cửa khẩu giữa Việt Nam và Campuchia, trọng điểm tại Tây Ninh. Mặt hàng, hồ sơ và cửa khẩu phù hợp được xem xét theo từng lô.',
      )),
      WAREHOUSE_ROAD,
      DESTINATION_AGENTS,
    ],
  },
  // Its speciality, the Vietnam–Cambodia border: the crossing, and the consolidation service with its own page and intake. The tagline is this
  // speciality's, confirmed by the owner and never translated.
  corridor: {
    tagline: 'Complex Customs. Connected Trade.',
    title: t('Customs, transit and LTL consolidation between Vietnam and Cambodia', 'Hải quan, quá cảnh và gom hàng lẻ Việt Nam – Campuchia'),
    text: t(
      'Road freight crosses at international border gates. Moc Bai (Tay Ninh) – Bavet is the road crossing between Ho Chi Minh City and Phnom Penh; another gate is assessed when the pickup or delivery point makes it the better route.',
      'Hàng vận chuyển đường bộ đi qua các cửa khẩu quốc tế. Mộc Bài (Tây Ninh) – Bavet là cửa khẩu đường bộ trên tuyến TP. Hồ Chí Minh – Phnom Penh; cửa khẩu khác được đánh giá khi điểm nhận hoặc điểm giao phù hợp hơn.',
    ),
    link: link('/logistics/vietnam-cambodia-consolidation', t('How Vietnam–Cambodia consolidation works', 'Cách ghép hàng Việt Nam – Campuchia')),
    transit: link(quotePath({ need: 'transit', from: 'logistics' }), t('Quote cargo in transit through Vietnam', 'Báo giá hàng quá cảnh qua Việt Nam')),
  },
  documents: {
    title: t('What to have ready', 'Hồ sơ nên chuẩn bị'),
    text: t(
      'Requirements depend on the goods and can change: each shipment is checked against the rules in force. This list is where most requests start.',
      'Yêu cầu phụ thuộc mặt hàng và có thể thay đổi: từng lô hàng được kiểm tra theo quy định hiện hành. Đa số yêu cầu bắt đầu từ danh sách này.',
    ),
    items: [
      t('Commercial invoice and packing list', 'Hóa đơn thương mại và phiếu đóng gói'),
      t('Sales contract or purchase order', 'Hợp đồng mua bán hoặc đơn đặt hàng'),
      t('Product description, with the HS code if you have it', 'Mô tả hàng hóa, kèm mã HS nếu đã có'),
      t('Certificate of origin, when a preferential duty is claimed', 'C/O, khi muốn hưởng thuế ưu đãi'),
      t('Permits or quarantine certificates, where the goods need them', 'Giấy phép hoặc giấy kiểm dịch, nếu mặt hàng yêu cầu'),
      t('Consignor and consignee details on both sides', 'Thông tin bên gửi và bên nhận ở hai nước'),
    ],
    link: link('/regulations', t('Official sources on trade and customs rules', 'Nguồn chính thức về quy định thương mại, hải quan')),
  },
  process: {
    title: t('How a shipment to or from Cambodia is coordinated', 'Một lô hàng đi hoặc về Campuchia được điều phối thế nào'),
    steps: [
      point(t('Describe the shipment', 'Mô tả lô hàng'), t('Goods, packing, quantity, pickup and delivery points.', 'Hàng hóa, đóng gói, số lượng, điểm nhận và điểm giao.')),
      point(t('Requirements check', 'Rà soát yêu cầu'), t('HS code, permits, origin and documents, on both sides.', 'Mã HS, giấy phép, xuất xứ và chứng từ ở cả hai nước.')),
      point(t('Route and scope', 'Tuyến và phạm vi'), t('Dedicated truck or consolidation, border gate and handover points, then a quote for that route.', 'Xe riêng hay ghép hàng, cửa khẩu và điểm bàn giao, rồi báo giá cho phương án đó.')),
      point(t('Documents and loading', 'Chứng từ và xếp hàng'), t('The document set is complete and checked before the goods leave.', 'Bộ chứng từ đầy đủ và được kiểm tra trước khi hàng rời kho.')),
      point(t('Border crossing', 'Qua cửa khẩu'), t('Declarations are lodged by the licensed party; we follow the handovers.', 'Đơn vị có chức năng khai báo; chúng tôi theo sát các điểm bàn giao.')),
      point(t('Delivery and records', 'Giao hàng và hồ sơ'), t('Goods handed over, documents returned, open points closed with you.', 'Hàng được bàn giao, chứng từ hoàn trả, các vấn đề còn lại được xử lý cùng bạn.')),
    ],
  },
  why: {
    title: t('Why HMV Global Logistics', 'Vì sao chọn HMV Global Logistics'),
    items: [
      { ...point(t('The Cambodian border, in depth', 'Chuyên sâu tuyến Campuchia'), t(
        'Customs, transit and LTL consolidation on this border are a speciality of the team, so the questions we ask are the ones that matter there.',
        'Hải quan, quá cảnh và gom hàng lẻ trên tuyến này là chuyên môn của đội ngũ, nên những câu hỏi đặt ra đều đúng việc cần làm.',
      )), link: link('/corridors/vietnam-cambodia', t('What moves on this corridor', 'Hàng hóa trên hành lang này')) },
      { ...point(t('Customs knowledge in the founding team', 'Chuyên môn hải quan trong đội ngũ sáng lập'), t(
        'The founders’ experience in customs, international trade and logistics shapes how each shipment is prepared.',
        'Kinh nghiệm hải quan, thương mại quốc tế và logistics của đội ngũ sáng lập định hình cách chuẩn bị từng lô hàng.',
      )), link: link('/about', t('Meet the founding team', 'Gặp đội ngũ sáng lập')) },
      { ...point(t('Planned with the sale, not after it', 'Tính cùng giao dịch, không phải sau giao dịch'), t(
        'HMV works on the sale as well as the shipment, so terms, documents and delivery are considered together.',
        'HMV làm việc cả phần mua bán lẫn phần giao hàng, nên điều kiện, chứng từ và giao nhận được tính cùng nhau.',
      )), link: link('/supply-chain', t('The shared supply chain capability', 'Năng lực chuỗi cung ứng dùng chung')) },
    ],
  },
  closing: {
    title: t('Have a shipment to move?', 'Bạn có lô hàng cần vận chuyển?'),
    text: t(
      'Describe the shipment and we will tell you what it needs. Scope, timing and cost are confirmed for each request.',
      'Hãy mô tả lô hàng, chúng tôi sẽ cho biết cần những gì. Phạm vi, thời gian và chi phí được xác nhận theo từng yêu cầu.',
    ),
  },
  cta: { ...CTA.logistics, to: quotePath({ from: 'logistics' }), label: t('Request a freight quote', 'Yêu cầu báo giá vận chuyển') },
  secondaryCta: { ...CTA.logistics, to: quotePath({ need: 'customs', from: 'logistics' }), label: t('Ask about customs or documents', 'Hỏi về hải quan, chứng từ') },
};
