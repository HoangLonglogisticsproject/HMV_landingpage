// Copy of the Logistics hub (/logistics, /vi/logistics): the public positioning of logistics as support for HMV Global's
// agricultural supply chain and international trade. Customs knowledge, port coordination and commercial experience, with
// scope, responsibilities and delivery options assessed for each inquiry. It states no cargo category, partner, network
// membership, fleet, certification, route coverage, transit time or guarantee. Built by `t(en, vi)`; the view picks a language.
const t = (en, vi) => ({ en, vi });
// A capability: its icon key (views/logistics/LogisticsView.jsx) and both languages' heading and copy.
const capability = (icon, titleEn, textEn, titleVi, textVi) => ({ icon, title: t(titleEn, titleVi), text: t(textEn, textVi) });

export const logisticsHub = {
  eyebrow: t('LOGISTICS SERVICES · CUSTOMS · INTERNATIONAL TRADE', 'DỊCH VỤ LOGISTICS · HẢI QUAN · THƯƠNG MẠI QUỐC TẾ'),
  title: t(['Logistics that supports', 'international trade.'], ['Logistics đồng hành cùng', 'thương mại quốc tế.']),
  lead: t(
    'HMV Global combines customs knowledge, port coordination and commercial experience to help businesses plan cross-border shipments and agricultural supply chains. Requirements, responsibilities and delivery options are assessed for each inquiry.',
    'HMV Global kết hợp chuyên môn hải quan, điều phối giao nhận tại cảng và kinh nghiệm thương mại để hỗ trợ doanh nghiệp hoạch định vận chuyển xuyên biên giới và chuỗi cung ứng nông sản. Nhu cầu, trách nhiệm và phương án giao nhận được đánh giá theo từng yêu cầu.',
  ),
  cta: t('Request Shipment Assessment', 'Gửi yêu cầu đánh giá vận chuyển'),
  expertise: {
    // The founding team's experience, never the company's age, and no number until it is evidenced.
    figures: t('Founding team experience in customs, international trade and logistics', 'Đội ngũ sáng lập có kinh nghiệm về hải quan, thương mại quốc tế và logistics'),
    label: t('The experience of the founding team, not the age of HMV Global.', 'Kinh nghiệm của đội ngũ sáng lập, không phải số năm hoạt động của HMV Global.'),
    link: t('About HMV Global', 'Về HMV Global'),
  },
  capabilities: [
    capability('customs', 'Customs & Documentation', 'Support businesses in reviewing shipment documentation, classification questions, origin requirements and the applicable customs process.',
      'Hải quan & chứng từ', 'Hỗ trợ doanh nghiệp rà soát hồ sơ lô hàng, các vấn đề phân loại, yêu cầu xuất xứ và quy trình hải quan áp dụng.'),
    capability('port', 'Port & Inland Coordination', 'Coordinate handovers among relevant parties, from port release planning to inland delivery arrangements, subject to the agreed scope.',
      'Điều phối tại cảng & nội địa', 'Điều phối các điểm bàn giao giữa các bên, từ kế hoạch nhận hàng tại cảng đến phương án giao nhận nội địa theo phạm vi thống nhất.'),
    capability('cost', 'Trade Cost Planning', 'Discuss freight terms, applicable charges and shipment requirements before commercial commitments are made.',
      'Hoạch định chi phí thương mại', 'Trao đổi điều kiện giao hàng, các khoản chi phí liên quan và yêu cầu lô hàng trước khi thống nhất cam kết thương mại.'),
    capability('assessment', 'Complex Shipment Assessment', 'Assess shipments with additional handling or documentation requirements, subject to applicable regulations and service availability.',
      'Đánh giá yêu cầu vận chuyển phức tạp', 'Đánh giá các lô hàng có yêu cầu bổ sung về chứng từ hoặc điều kiện xử lý, tùy theo quy định và khả năng cung cấp dịch vụ.'),
  ],
  corridor: {
    badge: t('CONSOLIDATION', 'GHÉP HÀNG'),
    title: t('Vietnam–Cambodia consolidation', 'Ghép hàng Việt Nam – Campuchia'),
    text: t(
      'B2B shipments that do not fill a truck? Read how HMV assesses a consolidated route between Vietnam and Cambodia.',
      'Lô hàng B2B chưa đủ một xe? Xem cách HMV đánh giá tuyến ghép hàng giữa Việt Nam và Campuchia.',
    ),
    link: t('Vietnam–Cambodia LTL consolidation', 'Ghép hàng Việt Nam – Campuchia'),
    packaging: t('Packaging & logistics', 'Quy cách đóng gói & vận chuyển'),
  },
  intelligence: {
    badge: t('TRADE & LOGISTICS INTELLIGENCE', 'KIẾN THỨC THƯƠNG MẠI & LOGISTICS'),
    title: t('Trade & Logistics Intelligence', 'Kiến thức thương mại & logistics'),
    text: t(
      'Practical guides for importers and buyers on port release, container charges, delivery terms, supplier quotations and supply agreements.',
      'Hướng dẫn thực tế cho doanh nghiệp nhập khẩu và người mua về điều kiện nhận hàng, phí container, điều kiện giao hàng, báo giá nhà cung cấp và hợp đồng cung ứng.',
    ),
    // The guides of data/articles/tradeIntelligenceArticles.js and data/articles/commercialIntelligenceArticles.js: each one's canonical
    // English key (`/blog/<slug>`), which a link localizes to the language's own slug, and its title. Written out here because the site menu, a client component,
    // imports this file and must not carry the guides' bodies; a test keeps both in step.
    guides: [
      { id: 'port-release-guide', slug: 'cargo-arrived-at-port-not-released', title: t('Cargo Arrived at Port but Cannot Be Collected: What Should Importers Check?', 'Hàng về cảng nhưng chưa lấy được: Doanh nghiệp cần kiểm tra những gì?') },
      { id: 'dem-det-storage-guide', slug: 'demurrage-detention-storage-charges', title: t('Demurrage, Detention and Storage Charges: What Is the Difference?', 'Phí DEM, DET và Storage là gì? Phân biệt và dự trù chi phí container') },
      { id: 'fob-cif-buyer-guide', slug: 'fob-vs-cif-buyer-guide', title: t('FOB vs CIF in B2B Trade: Comparing Costs, Risk and Procurement Offers', 'FOB và CIF khác nhau thế nào? Cách so sánh báo giá trong thương mại B2B') },
      { id: 'supplier-quotation-guide', slug: 'comparing-agricultural-supplier-quotations', title: t('How to Compare Agricultural Supplier Quotations: 10 Points to Check', 'So sánh báo giá nhà cung cấp nông sản: 10 điều cần kiểm tra') },
      { id: 'supply-agreement-guide', slug: 'negotiating-long-term-agricultural-supply-agreements', title: t('How to Negotiate a Long-Term Agricultural Supply Agreement', 'Những điều doanh nghiệp cần thống nhất khi đàm phán hợp đồng cung ứng nông sản dài hạn') },
    ],
  },
  closing: {
    title: t('Planning a cross-border shipment?', 'Bạn đang hoạch định một lô hàng xuyên biên giới?'),
    text: t(
      'Send a general shipment inquiry. Scope, timing and costs are confirmed against your requirements and applicable regulations.',
      'Gửi yêu cầu tổng quan về lô hàng. Phạm vi, thời gian và chi phí được xác nhận theo yêu cầu thực tế và quy định áp dụng.',
    ),
  },
};
