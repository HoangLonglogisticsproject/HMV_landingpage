// HMV Border Trade (/logistics): customs coordination and trade operations between Vietnam and Cambodia. HMV organises and
// prepares; a declaration is always lodged by the party licensed to do so, and no licence, customs-agent status, vehicle,
// warehouse or transit time is claimed. LTL (less than truckload, road) is never called CFS–CFS. Its consolidation service
// has its own page (/logistics/vietnam-cambodia-consolidation, data/logistics/vnCambodiaConsolidation.js).
import { quotePath } from '@/data/logistics/freight.js';
import { CTA, CUSTOMS, DESTINATION_AGENTS, REQUIREMENTS, WAREHOUSE_ROAD, item, link, point, t } from './copy.js';

export const BORDER_TRADE = {
  id: 'border-trade',
  statement: t('Vietnam–Cambodia customs coordination and cross-border trade operations', 'Điều phối hải quan và vận hành thương mại xuyên biên giới Việt Nam – Campuchia'),
  lead: t(
    'A sale between Vietnam and Cambodia is finished only when the goods are cleared, delivered and documented on both sides. HMV Border Trade coordinates that work: trade documents, customs formalities, cargo consolidation, road freight and the handover to your buyer.',
    'Một giao dịch giữa Việt Nam và Campuchia chỉ hoàn tất khi hàng được thông quan, giao nhận và đủ chứng từ ở cả hai phía. HMV Border Trade điều phối phần việc đó: chứng từ thương mại, thủ tục hải quan, gom hàng, vận tải đường bộ và bàn giao cho người mua.',
  ),
  audience: {
    title: t('Who we coordinate for', 'Chúng tôi điều phối cho ai'),
    items: [
      point(t('Exporters selling to Cambodia', 'Doanh nghiệp xuất hàng sang Campuchia'), t(
        'Manufacturers and traders in Vietnam who need goods cleared and delivered to a buyer in Cambodia.',
        'Nhà sản xuất và doanh nghiệp thương mại tại Việt Nam cần thông quan và giao hàng đến người mua ở Campuchia.',
      )),
      point(t('Importers and distributors in Cambodia', 'Nhà nhập khẩu và phân phối tại Campuchia'), t(
        'Buyers bringing orders from several Vietnamese suppliers into one shipment.',
        'Người mua cần gom đơn hàng từ nhiều nhà cung cấp Việt Nam vào một chuyến.',
      )),
      point(t('Factories and projects on both sides', 'Nhà máy và dự án ở hai nước'), t(
        'Materials, parts and equipment moving between sites in the two countries.',
        'Nguyên liệu, linh kiện và thiết bị di chuyển giữa các cơ sở ở hai nước.',
      )),
      point(t('Trading companies and 3PLs', 'Công ty thương mại và 3PL'), t(
        'Partners who need a coordinator on this corridor for their own customers.',
        'Đối tác cần một đơn vị điều phối trên hành lang này cho khách hàng của mình.',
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
      point(t('The papers fit one side, not both', 'Chứng từ hợp lệ bên này, vướng bên kia'), t(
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
    title: t('Services on the corridor', 'Dịch vụ trên hành lang'),
    text: t('Each part of the work with who performs it, quoted for the shipment in question.', 'Từng phần việc cùng đơn vị thực hiện, báo giá theo đúng lô hàng.'),
    items: [
      item('hmv', t('Trade documents', 'Chứng từ thương mại'), t(
        'Commercial invoice, packing list, contract terms and certificate-of-origin needs prepared and checked for each shipment.',
        'Hóa đơn thương mại, phiếu đóng gói, điều khoản hợp đồng và yêu cầu C/O được chuẩn bị và kiểm tra cho từng lô hàng.',
      )),
      REQUIREMENTS,
      item('hmv', t('Trade coordination between the two markets', 'Kết nối giao dịch giữa hai thị trường'), t(
        'One contact keeps the Vietnamese and the Cambodian party aligned on terms, papers and delivery.',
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
  // The corridor itself: the crossing, and the consolidation service with its own page and intake.
  corridor: {
    title: t('Moc Bai – Bavet, and the road between Ho Chi Minh City and Phnom Penh', 'Mộc Bài – Bavet và tuyến đường TP. Hồ Chí Minh – Phnom Penh'),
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
    title: t('How a shipment is coordinated', 'Một lô hàng được điều phối thế nào'),
    steps: [
      point(t('Describe the shipment', 'Mô tả lô hàng'), t('Goods, packing, quantity, pickup and delivery points.', 'Hàng hóa, đóng gói, số lượng, điểm nhận và điểm giao.')),
      point(t('Requirements check', 'Rà soát yêu cầu'), t('HS code, permits, origin and documents, on both sides.', 'Mã HS, giấy phép, xuất xứ và chứng từ ở cả hai nước.')),
      point(t('Route and scope', 'Tuyến và phạm vi'), t('Dedicated truck or consolidation, border gate and handover points, quoted for that scope.', 'Xe riêng hay ghép hàng, cửa khẩu và điểm bàn giao, báo giá theo đúng phạm vi.')),
      point(t('Papers and loading', 'Chứng từ và xếp hàng'), t('The document set is complete and checked before the goods leave.', 'Bộ chứng từ đầy đủ và được kiểm tra trước khi hàng rời kho.')),
      point(t('Border crossing', 'Qua cửa khẩu'), t('Declarations are lodged by the licensed party; we follow the handovers.', 'Đơn vị có chức năng khai báo; chúng tôi theo sát các điểm bàn giao.')),
      point(t('Delivery and records', 'Giao hàng và hồ sơ'), t('Goods handed over, papers returned, open points closed with you.', 'Hàng được bàn giao, chứng từ hoàn trả, các vấn đề còn lại được xử lý cùng bạn.')),
    ],
  },
  why: {
    title: t('Why HMV on this border', 'Vì sao chọn HMV trên tuyến này'),
    items: [
      { ...point(t('One corridor, in depth', 'Một hành lang, đi sâu'), t(
        'We concentrate on this border instead of selling every route, so the questions we ask are the ones that matter here.',
        'Chúng tôi tập trung vào tuyến biên giới này thay vì bán mọi tuyến, nên những câu hỏi đặt ra đều đúng việc cần làm ở đây.',
      )), link: link('/corridors/vietnam-cambodia', t('What moves on this corridor', 'Hàng hóa trên hành lang này')) },
      { ...point(t('Customs knowledge in the founding team', 'Chuyên môn hải quan trong đội ngũ sáng lập'), t(
        'The founders’ experience in customs, international trade and logistics shapes how each shipment is prepared.',
        'Kinh nghiệm hải quan, thương mại quốc tế và logistics của đội ngũ sáng lập định hình cách chuẩn bị từng lô hàng.',
      )), link: link('/about', t('Meet the founding team', 'Gặp đội ngũ sáng lập')) },
      { ...point(t('Planned with the sale, not after it', 'Tính cùng giao dịch, không phải sau giao dịch'), t(
        'HMV works on the sale as well as the shipment, so terms, papers and delivery are considered together.',
        'HMV làm việc cả phần mua bán lẫn phần giao hàng, nên điều kiện, chứng từ và giao nhận được tính cùng nhau.',
      )), link: link('/supply-chain', t('The shared supply chain capability', 'Năng lực chuỗi cung ứng dùng chung')) },
    ],
  },
  closing: {
    title: t('Have goods to move across this border?', 'Bạn có hàng cần qua biên giới này?'),
    text: t(
      'Describe the shipment and we will tell you what it needs. Scope, timing and cost are confirmed for each request.',
      'Hãy mô tả lô hàng, chúng tôi sẽ cho biết cần những gì. Phạm vi, thời gian và chi phí được xác nhận theo từng yêu cầu.',
    ),
  },
  cta: CTA.border,
  secondaryCta: { ...CTA.logistics, to: quotePath({ need: 'customs', from: 'logistics' }), label: t('Ask about customs or documents', 'Hỏi về hải quan, chứng từ') },
};
