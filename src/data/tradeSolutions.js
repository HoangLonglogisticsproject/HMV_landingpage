// Copy of the Trade Solutions page (/trade-solutions, /vi/trade-solutions; views/trade-solutions), the page of the Sourcing &
// International Trade line: what HMV Global brings to an international trade, as an Integrated Agricultural Supply Chain &
// International Trading Company, and sourcing on request beyond its agricultural catalogue. Five
// capabilities state the value; the seven steps show how they are applied, with what HMV does, what the buyer brings and
// the expected output (an intended output, never a guaranteed one). Buyer groups are the intended audiences, not a list of
// customers. HMV's commercial role, contractual responsibility and delivery commitments are defined for each trade; no
// price, margin, pricing method, negotiation tactic, cargo category, client, office or contract is stated. The leadership
// leadership's experience is the founding team's, never the company's age, and states no number until it is evidenced.
// Built by `t(en, vi)`; the view picks a language.
const t = (en, vi) => ({ en, vi });
// A capability (the five-item band and the steps' labels): its key, name and one line of value.
const capability = (key, nameEn, lineEn, nameVi, lineVi) => ({ key, name: t(nameEn, nameVi), line: t(lineEn, lineVi) });
// A buyer group: name, who it is, what HMV organises for it, and the existing page it leads to.
const audience = (key, href, copyEn, copyVi) => ({ key, href, name: t(copyEn[0], copyVi[0]), who: t(copyEn[1], copyVi[1]), needs: t(copyEn[2], copyVi[2]), link: t(copyEn[3], copyVi[3]) });
// A step of the trade: the capability it applies, then [title, HMV, buyer, expected output] in each language.
const step = (capabilityKey, en, vi) => ({
  capability: capabilityKey,
  title: t(en[0], vi[0]),
  hmv: t(en[1], vi[1]),
  buyer: t(en[2], vi[2]),
  output: t(en[3], vi[3]),
});

export const tradeSolutions = {
  hero: {
    badge: t('SOURCING & INTERNATIONAL TRADE', 'TÌM NGUỒN & THƯƠNG MẠI QUỐC TẾ'),
    title: t(['From sourcing', 'to trade execution.'], ['Từ nguồn cung', 'đến thực hiện giao dịch.']),
    lead: t(
      "HMV Global combines agricultural sourcing, international commercial negotiation and supply chain coordination to develop supply arrangements around each buyer's business requirements.",
      'HMV Global kết hợp năng lực tổ chức nguồn cung nông sản, đàm phán thương mại quốc tế và điều phối chuỗi cung ứng để xây dựng phương án cung ứng phù hợp với nhu cầu của từng doanh nghiệp.',
    ),
    // A sourcing request opens the Trade Desk on a product of the buyer's own (outside the catalogue too).
    primary: t('Send a sourcing request', 'Gửi yêu cầu tìm nguồn hàng'),
    secondary: t('See How We Organise a Trade', 'Xem cách HMV tổ chức giao dịch'),
    figures: t('Founding team experience in customs, international trade, logistics and agronomy', 'Đội ngũ sáng lập có kinh nghiệm về hải quan, thương mại quốc tế, logistics và nông học'),
    figuresLabel: t("The experience of HMV Global's founding team, not the age of the company.", 'Kinh nghiệm của đội ngũ sáng lập HMV Global, không phải số năm hoạt động của công ty.'),
    about: t('About our leadership', 'Về đội ngũ lãnh đạo'),
    photoAlt: t('HMV Global representatives in conversation beside a pile of dried cassava chips in a warehouse', 'Đại diện HMV Global trao đổi bên đống sắn lát khô trong nhà kho'),
    caption: t('On-site discussion · Photo supplied by HMV', 'Trao đổi tại cơ sở · Ảnh do HMV cung cấp'),
  },
  capabilities: {
    title: t('What HMV brings to a trade', 'HMV đóng góp gì cho một giao dịch'),
    intro: t('Five capabilities, applied within the scope agreed for each trade.', 'Năm năng lực, áp dụng trong phạm vi được thống nhất cho từng giao dịch.'),
    items: [
      capability('sourcing', 'Agricultural Sourcing', 'Supply matched to your specification, origin, season and volume.',
        'Tổ chức nguồn cung nông sản', 'Nguồn hàng phù hợp quy cách, xuất xứ, mùa vụ và sản lượng.'),
      capability('negotiation', 'Commercial Negotiation', 'Terms both sides can keep, negotiated directly, including in Chinese.',
        'Đàm phán thương mại', 'Điều kiện hai bên thực hiện được, đàm phán trực tiếp, kể cả bằng tiếng Trung.'),
      capability('contract', 'Contract Coordination', 'A clear agreement on scope, responsibilities, quality and documents.',
        'Điều phối hợp đồng', 'Thỏa thuận rõ ràng về phạm vi, trách nhiệm, chất lượng và chứng từ.'),
      capability('execution', 'Trade Execution', 'Supply, documents, customs and logistics coordinated to the agreed milestones.',
        'Thực hiện giao dịch', 'Nguồn hàng, chứng từ, hải quan và logistics được điều phối theo các mốc đã thống nhất.'),
      capability('long-term', 'Long-term Supply Development', 'Each shipment reviewed to build a recurring supply programme.',
        'Phát triển cung ứng dài hạn', 'Đánh giá từng lô hàng để phát triển chương trình cung ứng định kỳ.'),
    ],
  },
  audiences: {
    title: t('Who we organise trade for', 'HMV tổ chức giao dịch cho ai'),
    intro: t('Our approach is designed for four kinds of buyer and partner, each with different requirements.', 'Cách tiếp cận của HMV dành cho bốn nhóm người mua và đối tác, mỗi nhóm có yêu cầu riêng.'),
    items: [
      audience('industrial', '/products/dried-cassava-chips',
        ['Industrial Buyers', 'Manufacturers that need agricultural raw materials for production.', 'Raw-material specification · Volumes · Recurring supply · Delivery planning', 'Dried cassava chips'],
        ['Người mua công nghiệp', 'Nhà máy cần nguyên liệu nông sản cho sản xuất.', 'Quy cách nguyên liệu · Sản lượng · Nguồn cung định kỳ · Phương án giao nhận', 'Sắn lát khô']),
      audience('importers', '/products/passion-fruit',
        ['Importers & Distributors', 'Businesses that import and distribute agricultural products.', 'Sourcing · Quality requirements · Documents and trade terms · Supply calendar', 'Golden passion fruit'],
        ['Nhà nhập khẩu & phân phối', 'Doanh nghiệp nhập khẩu và phân phối nông sản.', 'Nguồn hàng · Yêu cầu chất lượng · Hồ sơ và điều kiện thương mại · Lịch cung ứng', 'Chanh dây vàng']),
      audience('foodservice', '/products/passion-fruit/foodservice',
        ['Foodservice & Hospitality', 'Hotels, restaurants and F&B businesses.', 'Product selection · Specifications for the intended use · Supply planned to your requirements', 'Passion fruit for foodservice'],
        ['Khách sạn, nhà hàng & F&B', 'Khách sạn, nhà hàng và doanh nghiệp F&B.', 'Lựa chọn sản phẩm · Quy cách theo mục đích sử dụng · Kế hoạch cung ứng theo yêu cầu', 'Chanh dây cho F&B']),
      audience('partners', '/logistics',
        ['Trade & Logistics Partners', 'Trading, import-export and logistics partners.', 'Shipment requirement assessment · Document coordination · Suitable commercial and operational options', 'Logistics'],
        ['Đối tác thương mại & logistics', 'Đối tác thương mại, xuất nhập khẩu và logistics.', 'Đánh giá yêu cầu giao nhận · Điều phối chứng từ · Phương án thương mại và vận hành phù hợp', 'Logistics']),
    ],
  },
  process: {
    title: t('How we organise a trade', 'Cách HMV tổ chức một giao dịch'),
    intro: t('Seven steps from your requirement to a lasting supply relationship. The scope of each step is agreed in the proposal.', 'Bảy bước từ yêu cầu của doanh nghiệp đến quan hệ cung ứng lâu dài. Phạm vi từng bước được thống nhất trong đề xuất.'),
    labels: { hmv: t('HMV', 'HMV'), buyer: t('Buyer', 'Người mua'), output: t('Expected output', 'Đầu ra dự kiến'), core: t('Core capability', 'Năng lực cốt lõi') },
    note: t('This is our proposed approach, not a commitment that every trade goes through every step.', 'Đây là cách tiếp cận đề xuất, không phải cam kết rằng mọi giao dịch đều trải qua đủ các bước.'),
    steps: [
      step('sourcing',
        ['Understand the buyer', 'We clarify the intended use, specification, volume, destination, timing and the requirements that matter most to you.', 'Intended use, specification and target schedule.', 'A written requirement brief.'],
        ['Hiểu nhu cầu người mua', 'HMV làm rõ mục đích sử dụng, quy cách, sản lượng, thị trường đích, lịch giao và những yêu cầu quan trọng nhất.', 'Mục đích sử dụng, quy cách và lịch dự kiến.', 'Bản tóm tắt yêu cầu bằng văn bản.']),
      step('sourcing',
        ['Organise the supply', 'We assess available supply against your specification, origin, season and volume.', 'Priorities and any origin or certification requirements.', 'A supply assessment for the proposal.'],
        ['Tổ chức nguồn cung', 'HMV đánh giá nguồn hàng theo quy cách, xuất xứ, mùa vụ và sản lượng.', 'Các ưu tiên và yêu cầu về xuất xứ hoặc chứng nhận (nếu có).', 'Đánh giá nguồn cung cho đề xuất.']),
      step('sourcing',
        ['Align quality requirements', 'We propose the quality parameters, sampling point, testing method, tolerances and supporting documents.', 'Agreement on the quality basis and which result prevails.', 'An agreed quality basis and, where relevant, a sample.'],
        ['Thống nhất yêu cầu chất lượng', 'HMV đề xuất chỉ tiêu chất lượng, nơi lấy mẫu, phương pháp kiểm nghiệm, dung sai và hồ sơ kèm theo.', 'Thống nhất cơ sở chất lượng và kết quả nào được ưu tiên.', 'Cơ sở chất lượng đã thống nhất và mẫu (khi phù hợp).']),
      step('negotiation',
        ['Negotiate commercial terms', "We negotiate price, volume, delivery schedule, payment terms, the Incoterms rule, each party's responsibilities, the scope of quality inspection and how deviations are handled.", 'Commercial priorities and limits.', 'Proposed commercial terms for mutual agreement.'],
        ['Đàm phán điều kiện thương mại', 'HMV đàm phán giá, sản lượng, lịch giao, điều kiện thanh toán, điều kiện Incoterms, trách nhiệm các bên, phạm vi kiểm định chất lượng và cách xử lý sai lệch.', 'Ưu tiên và giới hạn thương mại.', 'Các điều kiện thương mại đề xuất để hai bên thống nhất.']),
      step('contract',
        ['Structure the agreement', 'We set out the supply scope, responsibilities, contract conditions, document and inspection requirements, and how issues will be resolved.', 'Review of the terms with its team and advisers.', 'A commercial proposal and draft agreement for review.'],
        ['Hoàn thiện thỏa thuận', 'HMV làm rõ phạm vi cung ứng, phân chia trách nhiệm, điều kiện hợp đồng, yêu cầu chứng từ, điều kiện kiểm định và phương án xử lý phát sinh.', 'Xem xét điều khoản cùng đội ngũ và tư vấn.', 'Đề xuất thương mại và dự thảo thỏa thuận để các bên xem xét.']),
      step('execution',
        ['Coordinate trade execution', 'We coordinate supply, document preparation, the customs approach, logistics and the agreed delivery milestones.', 'Shipping instructions and receiving arrangements.', 'Each shipment coordinated against the agreed milestones.'],
        ['Điều phối thực hiện giao dịch', 'HMV điều phối nguồn hàng, chuẩn bị chứng từ, phương án hải quan, logistics và các mốc giao nhận đã thống nhất.', 'Chỉ dẫn giao hàng và phương án nhận hàng.', 'Từng lô hàng được điều phối theo các mốc đã thống nhất.']),
      step('long-term',
        ['Develop long-term supply', 'We review each shipment with you and discuss the next requirement.', 'Feedback and expected demand.', 'A recurring supply programme, where both sides agree to one.'],
        ['Phát triển cung ứng dài hạn', 'HMV cùng doanh nghiệp đánh giá từng lô hàng và trao đổi nhu cầu tiếp theo.', 'Phản hồi và nhu cầu dự kiến.', 'Chương trình cung ứng định kỳ, khi hai bên cùng thống nhất.']),
    ],
  },
  chinese: {
    eyebrow: t('CHINESE-LANGUAGE NEGOTIATION', 'ĐÀM PHÁN BẰNG TIẾNG TRUNG'),
    title: t('Direct Commercial Negotiation in Chinese', 'Đàm phán thương mại trực tiếp bằng tiếng Trung'),
    text: t(
      'Our team can conduct commercial discussions and negotiations directly in Mandarin Chinese, clarifying product specifications, procurement requirements, commercial terms and supply arrangements.',
      'Đội ngũ HMV có thể trao đổi và đàm phán thương mại trực tiếp bằng tiếng Trung, làm rõ quy cách sản phẩm, nhu cầu thu mua, điều kiện thương mại và phương án cung ứng.',
    ),
    // The existing Simplified Chinese procurement page (data/cassava/cassavaChina.js), in the page's language: no unreviewed Chinese copy.
    link: t('Chinese-language procurement page for dried cassava chips', 'Trang thu mua sắn lát khô bằng tiếng Trung'),
  },
  role: {
    title: t('Our role in your trade', 'Vai trò của HMV trong giao dịch'),
    paragraphs: [
      t("HMV's commercial role, contractual responsibilities and scope of execution are defined for each trade, in the individual proposal and agreement.",
        'Vai trò thương mại, trách nhiệm hợp đồng và phạm vi thực hiện của HMV được xác định cho từng giao dịch, trong đề xuất và thỏa thuận cụ thể.'),
      t('Depending on the trade, that scope can cover supply, commercial negotiation, contract coordination, documentation and logistics. It is written down before anything is agreed, so both sides know who is responsible for what.',
        'Tùy giao dịch, phạm vi này có thể gồm nguồn cung, đàm phán thương mại, điều phối hợp đồng, chứng từ và logistics, và được ghi rõ trước khi hai bên thống nhất để mỗi bên biết mình chịu trách nhiệm phần nào.'),
    ],
  },
  evidence: {
    title: t('What you can review', 'Thông tin doanh nghiệp có thể xem trước'),
    links: [
      { href: '/about', label: t('Company and leadership information', 'Thông tin doanh nghiệp và đội ngũ lãnh đạo') },
      { href: '/products/dried-cassava-chips#quality', label: t('Dried cassava chips: product information and an independent sample analysis', 'Sắn lát khô: thông tin sản phẩm và phân tích mẫu độc lập') },
      { href: '/blog/china-cassava-chip-imports-2026', label: t('Market analysis with original sources', 'Phân tích thị trường kèm nguồn gốc') },
      { href: '/activities', label: t('Photographs supplied by HMV', 'Ảnh hoạt động do HMV cung cấp') },
    ],
    note: t('Further documents can be discussed on request, where HMV is permitted to share them.', 'Các tài liệu khác có thể trao đổi theo yêu cầu, trong phạm vi HMV được phép chia sẻ.'),
  },
  // Who performs each part of the line's work (the scope of data/ecosystem/ecosystem.js).
  scope: {
    title: t('Who does what', 'Ai thực hiện việc gì'),
    text: t(
      'Sourcing is not limited to HMV’s agricultural catalogue: a request for another B2B product is reviewed before any proposal. Nothing is confirmed until HMV makes one.',
      'Việc tìm nguồn không giới hạn trong danh mục nông sản của HMV: yêu cầu cho sản phẩm B2B khác được xem xét trước khi đề xuất. Chưa có cam kết nào cho đến khi HMV đưa ra đề xuất.',
    ),
  },
  closing: {
    title: t('Discuss your requirement', 'Trao đổi nhu cầu của doanh nghiệp'),
    text: t('Tell us what you need to source or ship: each request goes to the team that handles it.', 'Cho chúng tôi biết doanh nghiệp cần tìm nguồn hay vận chuyển mặt hàng gì: mỗi yêu cầu được chuyển đến bộ phận phụ trách.'),
  },
};
