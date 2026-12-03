// Commercial Intelligence (PR #49): two general educational guides, EN and VI, appended to HMV Insights after the trade
// intelligence guides (data/articles.js). They help a buyer compare supplier quotations and prepare a long-term supply
// agreement; they state no HMV price, margin, pricing method, negotiation tactic, customer or supply commitment, and the
// worked comparison is hypothetical. External references are public sources each opened and read for the claim they
// support (tradeIntelligenceArticles.test.js / commercialIntelligenceArticles.test.js SOURCES). Organization as author.
// Block shapes: bundled.js `toDoc`; inline links `[text](path)` are written per language. `cover` names the article's
// editorial cover (features/articles/EditorialCover.jsx): an original SVG graphic, not documentary evidence.
import { MARKET_ARTICLE } from './cassavaChinaMarket.js';

const QUOTATIONS = { en: '/blog/comparing-agricultural-supplier-quotations', vi: '/vi/tin-tuc/so-sanh-bao-gia-nha-cung-cap-nong-san' };
const MARKET = { en: `/blog/${MARKET_ARTICLE.en}`, vi: `/vi/tin-tuc/${MARKET_ARTICLE.vi}` };
const FOB_CIF = { en: '/blog/fob-vs-cif-buyer-guide', vi: '/vi/tin-tuc/fob-va-cif-khac-nhau-the-nao' };
const CHARGES = { en: '/blog/demurrage-detention-storage-charges', vi: '/vi/tin-tuc/phi-dem-det-storage' };
const QUALITY = { en: '/blog/dried-cassava-chips-quality-procurement-guide', vi: '/vi/tin-tuc/chat-luong-san-lat-kho-huong-dan-thu-mua' };
const CASSAVA = { en: '/products/dried-cassava-chips', vi: '/vi/san-pham/san-lat-kho' };
const PASSION = { en: '/products/passion-fruit', vi: '/vi/san-pham/chanh-day' };
const TRADE = { en: '/trade-solutions', vi: '/vi/trade-solutions' };

const ICC = 'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/';
const ITA_INCOTERMS = 'https://www.trade.gov/know-your-incoterms';
const ITA_PAYMENT = 'https://www.trade.gov/methods-payment';
const GAFTA = 'https://www.gafta.com/contracts/';

const quotationsEn = [
  ['p', 'Two supplier quotations can only be compared meaningfully when they cover a comparable product specification and commercial scope, or when the differences between them have been identified and assessed. Agricultural quotations rarely line up exactly, so a price difference on its own may say little. Before comparing prices, review every offer across ten points: specification, quality and inspection basis, quantity and tolerances, Incoterms rule and named place, freight and insurance scope, delivery schedule, payment conditions, documents, supply continuity and the procedure for non-conforming goods.'],
  ['h2', 'Why two quotations can look comparable and still differ'],
  ['p', 'Every quotation rests on commercial conditions. Two suppliers quoting the same product name may be working from different moisture limits, laboratories, delivery points and payment terms. Those differences are built into the unit price, so comparing prices alone hides them.'],
  ['p', 'This matters most for agricultural raw materials, where quality varies from lot to lot and season to season. A dried cassava chips offer quoted on one starch and moisture basis is a different commercial offer from one quoted on another, even when both are called "dried cassava chips".'],
  ['h2', 'Ten points to align before comparing prices'],
  ['ol', [
    ['Product specification.', `Check that each offer refers to the same product form, grade and specification, written down rather than implied. For [dried cassava chips](${CASSAVA.en}), that means the parameters your process depends on, such as starch, moisture, fibre, ash and sand. For fresh [passion fruit](${PASSION.en}), it means variety, size, ripeness and packing. If one supplier quotes against your specification and another against its own standard, the prices cannot be compared yet.`],
    ['Quality and inspection basis.', `Ask who takes the sample, where (at loading or at destination), which laboratory analyses it and which method it uses. The analysis of one sample describes that sample, not every future shipment. Agree in advance which result prevails if the loading and destination results differ. The [dried cassava chips quality guide](${QUALITY.en}) explains the parameters buyers usually discuss.`],
    ['Quantity and tolerances.', 'Check the unit, the weight basis (for example shipped weight or landed weight) and the tolerance in either direction. A lower price on a smaller committed quantity, or with a wide tolerance, can leave part of your requirement uncovered.'],
    ['Incoterms rule and named place.', `FOB at a Vietnamese port and CIF at a destination port are different offers, not different prices for the same offer. Note the Incoterms version and the exact named place. Incoterms rules allocate costs, risks and tasks between seller and buyer, but they do not set the price or the payment method, decide when ownership passes, or deal with goods that do not conform; those belong in the contract. The [FOB and CIF guide](${FOB_CIF.en}) explains the difference.`],
    ['Freight and insurance scope.', 'Where the seller arranges carriage, check what the freight covers, which surcharges are excluded, and whether cargo insurance is included, on what terms and for whose benefit. Where you arrange freight yourself, obtain your own freight quotation before comparing.'],
    ['Delivery schedule.', 'A price is tied to a shipment period. Compare when each supplier can ship, whether partial shipments are allowed and how the season affects availability. An offer that cannot meet your production calendar carries a cost that does not appear in the price.'],
    ['Payment conditions.', 'Payment terms move risk and working capital between buyer and seller. Cash in advance, letters of credit, documentary collections, open account and consignment each balance that risk differently, and none of them replaces an agreed quality and inspection basis. A lower price that requires full prepayment can cost more, once financing and risk are counted, than a higher price on documentary terms.'],
    ['Documentation responsibilities.', `List which documents each supplier will provide, and when: commercial invoice, packing list, transport document, certificate of origin, phytosanitary certificate, analysis certificate and anything your destination requires. Missing or late documents can delay clearance and add port and container charges; see the guide to [demurrage, detention and storage](${CHARGES.en}).`],
    ['Supply continuity.', `Ask whether the supplier can repeat the offer next month and the month after, from which origins, and what happens when one source is short. In January–September 2026, [China's dried cassava chip imports shifted sharply between supplying countries](${MARKET.en}), a reminder that continuity can matter as much as price.`],
    ['Non-conforming goods.', 'Agree how a quality or quantity problem will be handled before it happens: the notice period, retained reference samples, independent re-testing, and whether the remedy is a price adjustment, replacement or rejection. An unclear claims procedure can increase uncertainty and the risk of disputes.'],
  ]],
  ['h2', 'Costs that do not appear in the unit price'],
  ['p', 'Once the offers are on a comparable basis, list the costs each one leaves to you. They depend on the trade, but usually include:'],
  ['ul', [
    'Freight, surcharges and insurance not included in the quotation.',
    'Port and terminal charges at origin and destination, and container charges if collection is delayed.',
    "Import duties and taxes, which depend on the product's classification, its origin and the importing country's rules. Check them against the official tariff of the importing country or with a licensed customs broker; this guide does not calculate them.",
    'Inspection, sampling and laboratory fees.',
    'The cost of financing the payment terms.',
    'Quality-related costs: re-sorting, downgrading, rejected lots and the time spent resolving claims.',
    'The cost of a late or missed shipment to your own production or sales plan.',
  ]],
  ['p', 'None of these needs a formula to be useful. Writing them next to each offer shows which quotation is really lower and which only looks lower.'],
  ['h2', 'An illustrative comparison'],
  ['p', 'The two offers below are hypothetical. They are not HMV quotations or market prices; they show how a comparison changes once its conditions are visible.'],
  ['ul', [
    ['Offer A:', "lower unit price, FOB origin port; quality analysed by the supplier's own laboratory at loading; full payment in advance; one shipment window; no written claims procedure."],
    ['Offer B:', 'higher unit price, CFR destination port, so the seller arranges the freight; CFR does not itself require the seller to arrange cargo insurance, so insurance is reviewed as a separate item; sample analysed by an independent laboratory both parties agreed; letter of credit; monthly shipments over six months; written claims procedure.'],
  ]],
  ['p', 'Offer A may suit a one-off purchase from a supplier you already know well. For a factory that needs steady monthly supply, Offer B may be the stronger option once freight, insurance, financing and quality risk are reviewed, but that depends on the actual figures. The point is not that the higher price wins: both offers are assessed on the same visible terms.'],
  ['h2', 'Supplier Quotation Review Checklist'],
  ['p', 'Use these questions to review each quotation before comparing prices. The checklist is a general reference, not a scoring tool.'],
  ['ul', [
    ['Specification:', 'Is the product described against our written specification, with the same parameters and limits?'],
    ['Quality basis:', 'Who samples, where, with which laboratory and method, and which result prevails?'],
    ['Quantity:', 'What is the unit, the weight basis and the tolerance?'],
    ['Delivery term:', 'Which Incoterms rule, which version and which exact named place?'],
    ['Freight and insurance:', 'What is included, what is excluded and what is subject to surcharge?'],
    ['Schedule:', 'Which shipment period, and are partial shipments allowed?'],
    ['Payment:', 'Which method and timing, and what does it cost us to finance?'],
    ['Documents:', 'Which documents, issued by whom, and by when?'],
    ['Continuity:', 'Can the supplier repeat this offer, and from which origins?'],
    ['Non-conformity:', 'What is the notice period, the re-testing procedure and the remedy?'],
    ['Validity:', 'How long is the quotation valid, and what can change before confirmation?'],
  ]],
  ['h2', 'Where HMV Global can help'],
  ['p', "HMV Global organises agricultural trade from Vietnam. Within the scope agreed for each enquiry, we help clarify your purchase requirement, discuss specifications, assess whether available supply can meet them, align what a quotation covers, negotiate commercial terms and coordinate the contract and its execution. Our aim is to make the terms of each offer clear before they are agreed; HMV's role, responsibilities and delivery commitments are defined in each proposal and agreement."],
  ['p', `Our team also negotiates directly in Mandarin Chinese. See [how we organise a trade](${TRADE.en}), or start from [dried cassava chips](${CASSAVA.en}) or [passion fruit](${PASSION.en}).`],
  ['h2', 'References'],
  ['ul', [
    `[International Chamber of Commerce: Incoterms® 2020](${ICC})`,
    `[U.S. International Trade Administration: Know Your Incoterms](${ITA_INCOTERMS})`,
    `[U.S. International Trade Administration: Methods of Payment](${ITA_PAYMENT})`,
    `[China's dried cassava chips imports, January–September 2026, with original sources](${MARKET.en})`,
  ]],
  ['p', 'This guide is general commercial education. It is not legal, tax or customs advice for a specific transaction.'],
];

const quotationsVi = [
  ['p', 'Hai báo giá của nhà cung cấp chỉ có thể so sánh có ý nghĩa khi chúng có quy cách sản phẩm và phạm vi thương mại tương đương, hoặc khi những điểm khác biệt đã được xác định và đánh giá. Báo giá nông sản hiếm khi khớp nhau hoàn toàn, nên chênh lệch giá tự nó có thể chưa nói lên nhiều. Trước khi so giá, hãy xem xét từng báo giá theo mười điểm: quy cách sản phẩm, cơ sở chất lượng và kiểm định, số lượng và dung sai, điều kiện Incoterms và địa điểm chỉ định, phạm vi cước và bảo hiểm, lịch giao hàng, điều kiện thanh toán, chứng từ, khả năng cung ứng liên tục và cách xử lý hàng không phù hợp.'],
  ['h2', 'Vì sao hai báo giá trông tương tự nhưng chưa thể so sánh trực tiếp'],
  ['p', 'Mỗi báo giá được xây dựng trên những điều kiện thương mại nhất định. Hai nhà cung cấp chào cùng một tên sản phẩm có thể đang dựa trên giới hạn độ ẩm, phòng thí nghiệm, điểm giao hàng và điều kiện thanh toán khác nhau. Những khác biệt này đã nằm sẵn trong đơn giá, nên nếu chỉ so đơn giá, doanh nghiệp sẽ không nhìn thấy chúng.'],
  ['p', 'Điều này đặc biệt quan trọng với nguyên liệu nông sản, khi chất lượng thay đổi theo lô và theo mùa. Một báo giá sắn lát khô theo một cơ sở tinh bột và độ ẩm là một đề xuất thương mại khác với báo giá theo cơ sở khác, dù cả hai đều được gọi là "sắn lát khô".'],
  ['h2', 'Mười điểm cần thống nhất trước khi so giá'],
  ['ol', [
    ['Quy cách sản phẩm.', `Kiểm tra mỗi báo giá có cùng dạng sản phẩm, phân hạng và quy cách, được ghi thành văn bản chứ không chỉ ngầm hiểu. Với [sắn lát khô](${CASSAVA.vi}), đó là các chỉ tiêu mà quy trình sản xuất của doanh nghiệp phụ thuộc vào, như tinh bột, độ ẩm, xơ, tro và cát sạn. Với [chanh dây](${PASSION.vi}) tươi, đó là giống, kích cỡ, độ chín và quy cách đóng gói. Nếu một bên chào theo quy cách của doanh nghiệp còn bên kia theo tiêu chuẩn riêng của họ, hai mức giá chưa thể so sánh.`],
    ['Cơ sở chất lượng và kiểm định.', `Hỏi rõ ai lấy mẫu, lấy ở đâu (khi đóng hàng hay tại nơi đến), phòng thí nghiệm nào phân tích và theo phương pháp nào. Kết quả phân tích một mẫu chỉ mô tả mẫu đó, không phải mọi lô hàng sau này. Thống nhất trước kết quả nào được ưu tiên nếu kết quả tại nơi đóng hàng và nơi đến khác nhau. [Hướng dẫn chất lượng sắn lát khô](${QUALITY.vi}) giải thích các chỉ tiêu người mua thường trao đổi.`],
    ['Số lượng và dung sai.', 'Kiểm tra đơn vị tính, cơ sở trọng lượng (ví dụ trọng lượng khi xếp hàng hay khi dỡ hàng) và dung sai cả hai chiều. Giá thấp hơn nhưng số lượng cam kết ít hơn, hoặc dung sai rộng, có thể khiến một phần nhu cầu không được đáp ứng.'],
    ['Điều kiện Incoterms và địa điểm chỉ định.', `FOB tại một cảng Việt Nam và CIF tại cảng đến là hai đề xuất khác nhau, không phải hai mức giá của cùng một đề xuất. Ghi rõ phiên bản Incoterms và địa điểm chỉ định chính xác. Incoterms phân chia chi phí, rủi ro và nghĩa vụ giữa người bán và người mua, nhưng không quy định giá, phương thức thanh toán, thời điểm chuyển quyền sở hữu hay cách xử lý hàng không phù hợp; những nội dung đó thuộc về hợp đồng. Xem thêm [FOB và CIF khác nhau thế nào](${FOB_CIF.vi}).`],
    ['Phạm vi cước và bảo hiểm.', 'Khi người bán thuê phương tiện vận tải, kiểm tra cước đã gồm những gì, phụ phí nào bị loại trừ, và bảo hiểm hàng hóa có được bao gồm không, theo điều kiện nào và ai là người được hưởng. Khi doanh nghiệp tự thuê vận tải, hãy lấy báo giá cước riêng trước khi so sánh.'],
    ['Lịch giao hàng.', 'Mỗi mức giá gắn với một thời gian giao hàng. So sánh khi nào mỗi bên có thể giao, có cho phép giao từng phần không và mùa vụ ảnh hưởng thế nào đến nguồn hàng. Một đề xuất không đáp ứng được lịch sản xuất của doanh nghiệp có chi phí không thể hiện trong giá.'],
    ['Điều kiện thanh toán.', 'Điều kiện thanh toán dịch chuyển rủi ro và vốn lưu động giữa người mua và người bán. Trả tiền trước, thư tín dụng (L/C), nhờ thu kèm chứng từ, ghi sổ và ký gửi phân bổ rủi ro theo những cách khác nhau, và không phương thức nào thay thế được cơ sở chất lượng và kiểm định đã thống nhất. Một mức giá thấp hơn nhưng yêu cầu trả trước toàn bộ có thể đắt hơn, khi tính chi phí vốn và rủi ro, so với một mức giá cao hơn thanh toán theo chứng từ.'],
    ['Trách nhiệm chứng từ.', `Liệt kê mỗi nhà cung cấp sẽ cung cấp chứng từ nào và khi nào: hóa đơn thương mại, phiếu đóng gói, chứng từ vận tải, giấy chứng nhận xuất xứ, giấy chứng nhận kiểm dịch thực vật, chứng thư phân tích và các chứng từ thị trường đích yêu cầu. Chứng từ thiếu hoặc chậm có thể làm chậm thông quan và phát sinh phí tại cảng; xem [phí DEM, DET và Storage](${CHARGES.vi}).`],
    ['Khả năng cung ứng liên tục.', `Hỏi nhà cung cấp có thể lặp lại đề xuất trong tháng sau và các tháng tiếp theo không, từ những nguồn nào, và điều gì xảy ra khi một nguồn thiếu hàng. Trong 9 tháng đầu năm 2026, [cơ cấu nguồn cung sắn lát nhập khẩu của Trung Quốc thay đổi mạnh giữa các nước](${MARKET.vi}), cho thấy tính liên tục của nguồn cung có thể quan trọng không kém giá.`],
    ['Hàng không phù hợp.', 'Thống nhất cách xử lý vấn đề chất lượng hoặc số lượng trước khi nó xảy ra: thời hạn thông báo, mẫu lưu đối chứng, kiểm nghiệm lại độc lập, và biện pháp là điều chỉnh giá, thay thế hay từ chối nhận hàng. Quy trình khiếu nại không rõ ràng có thể làm tăng bất định và nguy cơ tranh chấp.'],
  ]],
  ['h2', 'Những chi phí không nằm trong đơn giá'],
  ['p', 'Khi các đề xuất đã ở trên cơ sở tương đương, hãy liệt kê những chi phí mỗi đề xuất để lại cho doanh nghiệp. Chúng tùy giao dịch, nhưng thường gồm:'],
  ['ul', [
    'Cước, phụ phí và bảo hiểm chưa có trong báo giá.',
    'Phí cảng và bến bãi tại nơi đi, nơi đến, và phí container nếu nhận hàng chậm.',
    'Thuế nhập khẩu và các loại thuế khác, phụ thuộc mã phân loại, xuất xứ và quy định của nước nhập khẩu. Cần đối chiếu biểu thuế chính thức hoặc hỏi đại lý hải quan có thẩm quyền; bài viết này không tính thuế.',
    'Phí giám định, lấy mẫu và phân tích.',
    'Chi phí vốn theo điều kiện thanh toán.',
    'Chi phí liên quan đến chất lượng: phân loại lại, hạ cấp, lô bị từ chối và thời gian xử lý khiếu nại.',
    'Thiệt hại cho kế hoạch sản xuất hoặc kinh doanh khi lô hàng giao chậm hoặc không giao.',
  ]],
  ['p', 'Không cần công thức để danh sách này hữu ích. Ghi các khoản này cạnh từng đề xuất sẽ cho thấy báo giá nào thực sự thấp hơn và báo giá nào chỉ trông thấp hơn.'],
  ['h2', 'Một ví dụ minh họa'],
  ['p', 'Hai đề xuất dưới đây là giả định. Đây không phải báo giá của HMV hay giá thị trường; ví dụ chỉ cho thấy việc so sánh thay đổi ra sao khi các điều kiện được làm rõ.'],
  ['ul', [
    ['Đề xuất A:', 'đơn giá thấp hơn, FOB cảng xuất; chất lượng do phòng thí nghiệm của chính nhà cung cấp phân tích khi đóng hàng; trả trước toàn bộ; một đợt giao; không có quy trình khiếu nại bằng văn bản.'],
    ['Đề xuất B:', 'đơn giá cao hơn, CFR cảng đến, tức người bán thuê vận tải; điều kiện CFR tự nó không yêu cầu người bán mua bảo hiểm hàng hóa, nên bảo hiểm được xem xét như một khoản riêng; mẫu do phòng thí nghiệm độc lập mà hai bên cùng chọn phân tích; thanh toán bằng L/C; giao hằng tháng trong sáu tháng; có quy trình khiếu nại bằng văn bản.'],
  ]],
  ['p', 'Đề xuất A có thể phù hợp cho một lần mua với nhà cung cấp doanh nghiệp đã hiểu rõ. Với một nhà máy cần nguồn cung đều đặn hằng tháng, đề xuất B có thể là phương án tốt hơn khi đã xem xét cước, bảo hiểm, chi phí vốn và rủi ro chất lượng, nhưng điều đó phụ thuộc vào số liệu thực tế. Vấn đề không phải giá cao hơn luôn thắng, mà là cả hai đề xuất được đánh giá trên cùng những điều kiện rõ ràng.'],
  ['h2', 'Bảng kiểm tra báo giá nhà cung cấp'],
  ['p', 'Dùng các câu hỏi sau để rà soát từng báo giá trước khi so giá. Đây là tài liệu tham khảo chung, không phải công cụ chấm điểm.'],
  ['ul', [
    ['Quy cách:', 'Sản phẩm có được mô tả theo quy cách bằng văn bản của chúng ta, cùng chỉ tiêu và giới hạn không?'],
    ['Cơ sở chất lượng:', 'Ai lấy mẫu, ở đâu, phòng thí nghiệm và phương pháp nào, kết quả nào được ưu tiên?'],
    ['Số lượng:', 'Đơn vị, cơ sở trọng lượng và dung sai là gì?'],
    ['Điều kiện giao hàng:', 'Incoterms nào, phiên bản nào, địa điểm chỉ định chính xác ở đâu?'],
    ['Cước và bảo hiểm:', 'Đã gồm những gì, loại trừ những gì, khoản nào có thể bị tính phụ phí?'],
    ['Lịch giao:', 'Thời gian giao hàng nào, có được giao từng phần không?'],
    ['Thanh toán:', 'Phương thức và thời hạn nào, chi phí vốn cho chúng ta là bao nhiêu?'],
    ['Chứng từ:', 'Những chứng từ nào, do ai phát hành, khi nào có?'],
    ['Tính liên tục:', 'Nhà cung cấp có lặp lại được đề xuất này không, từ những nguồn nào?'],
    ['Hàng không phù hợp:', 'Thời hạn thông báo, quy trình kiểm nghiệm lại và biện pháp xử lý là gì?'],
    ['Hiệu lực:', 'Báo giá có hiệu lực bao lâu, điều gì có thể thay đổi trước khi xác nhận?'],
  ]],
  ['h2', 'HMV Global có thể hỗ trợ ở đâu'],
  ['p', 'HMV Global tổ chức giao dịch nông sản từ Việt Nam. Trong phạm vi được thống nhất cho từng yêu cầu, HMV giúp làm rõ yêu cầu mua hàng, trao đổi quy cách, đánh giá khả năng nguồn hàng đáp ứng, thống nhất phạm vi báo giá, đàm phán điều kiện thương mại, điều phối hợp đồng và thực hiện giao dịch. Mục tiêu của chúng tôi là giúp các điều kiện của từng đề xuất được làm rõ trước khi hai bên thống nhất; vai trò, trách nhiệm và cam kết giao nhận của HMV được xác định trong từng đề xuất và thỏa thuận.'],
  ['p', `Đội ngũ HMV cũng đàm phán trực tiếp bằng tiếng Trung. Xem [cách HMV tổ chức một giao dịch](${TRADE.vi}), hoặc bắt đầu từ [sắn lát khô](${CASSAVA.vi}) hay [chanh dây](${PASSION.vi}).`],
  ['h2', 'Nguồn tham khảo'],
  ['ul', [
    `[Phòng Thương mại Quốc tế (ICC): Incoterms® 2020](${ICC})`,
    `[Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Know Your Incoterms](${ITA_INCOTERMS})`,
    `[Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Methods of Payment](${ITA_PAYMENT})`,
    `[Nhập khẩu sắn lát khô của Trung Quốc 9 tháng 2026, kèm nguồn gốc](${MARKET.vi})`,
  ]],
  ['p', 'Bài viết mang tính giáo dục thương mại chung, không phải tư vấn pháp lý, thuế hay hải quan cho một giao dịch cụ thể.'],
];

const agreementsEn = [
  ['p', 'A long-term supply agreement works when both sides agree how the programme will run month after month, not only what the first shipment costs. Before negotiating price, agree twelve things: the specification, the quality basis and testing, periodic volumes, the delivery schedule, how much flexibility each side has, the pricing mechanism, payment, delivery responsibilities, documents, inspection and acceptance, how non-conforming shipments are handled, and how the agreement is reviewed and renewed. Price is one of the twelve.'],
  ['h2', 'A single shipment and a supply programme are different negotiations'],
  ['p', 'In a single purchase, the parties agree one product, one shipment and one set of documents. In a supply programme, they agree a way of working: how volumes are called off, how quality stays consistent from lot to lot, how the schedule adapts to the season and to demand, and how problems are settled without stopping supply. The buyer is buying predictability as well as product; the supplier is committing capacity it could sell elsewhere.'],
  ['ul', [
    ['Volume:', 'one quantity becomes a monthly or periodic volume within an agreed range.'],
    ['Quality:', 'one inspection becomes a consistent basis applied to every lot.'],
    ['Price:', 'one price becomes a mechanism for setting or reviewing price over time.'],
    ['Relationship:', 'one transaction becomes a series of reviews, adjustments and renewals.'],
  ]],
  ['h2', 'Twelve points to agree'],
  ['ol', [
    ['Product specification.', 'Write the specification down, with the parameters, limits and test methods that matter for your use, and give it a version number. Keep reference samples. When the specification changes, change it in writing for future shipments rather than renegotiating lot by lot.'],
    ['Quality basis and testing.', 'Agree where samples are taken, by whom, which laboratory analyses them and which result prevails. For a programme, also agree how often testing takes place and who pays for it.'],
    ['Periodic volume.', 'Agree the monthly or periodic volume, the range within which it can move and how each shipment is called off. A volume without a call-off procedure is an intention, not a plan.'],
    ['Delivery schedule.', 'Agree shipment windows and how far in advance they are confirmed. Agricultural supply follows the season: for products dried in the sun, such as unpeeled sun-dried cassava chips, the weather affects how quickly volume can be prepared.'],
    ['Supply flexibility.', "Agree how much notice each side needs to change volume or timing, and what happens when a source is short. If alternative origins are to be used, they must meet the agreed specification and the applicable origin, documentation, import and product requirements; the buyer's consent alone is not sufficient. Events beyond either party's control need a clause both sides have actually read."],
    ['Pricing mechanism.', 'Decide how price is set over the term: fixed for each shipment, fixed for a period, or reviewed against an agreed reference at agreed intervals. Each approach shares market risk differently between buyer and seller. The mechanism matters as much as the opening number, because it decides what happens when the market moves.'],
    ['Payment arrangements.', 'Agree the payment method and timing for the programme, and whether they can change as the relationship develops. Cash in advance, letters of credit, documentary collections, open account and consignment each balance risk differently between exporter and importer, and none of them replaces an agreed quality and inspection basis.'],
    ['Delivery responsibilities.', `State the Incoterms rule, its version and the named place for each shipment or route. Incoterms rules allocate costs, risks and tasks, but they do not deal with price, payment, transfer of ownership or remedies for non-conforming goods, so the agreement has to. The [FOB and CIF guide](${FOB_CIF.en}) explains two common rules.`],
    ['Documentation.', 'Confirm which documents are required, who is responsible for providing them and when they must be available. Record agreed commercial terms and subsequent changes clearly. Verify the applicable legal and contract-formation requirements for each transaction with appropriate legal advisers.'],
    ['Inspection and acceptance.', 'Agree where and when goods are inspected, and at what point a shipment counts as accepted. Without this, the same lot can be accepted at loading and rejected at destination.'],
    ['Non-conforming shipments.', 'Agree the notice period for quality or quantity claims, how retained samples and independent re-testing are used, and the order of remedies: price adjustment, replacement or rejection. Agree how disputes will be resolved. In some agricultural trades, parties use the standard contract forms and arbitration of a trade association; Gafta, for example, publishes standard forms for the grain and feed trade. Whether such a form suits your trade is for the parties and their advisers to decide.'],
    ['Review and renewal.', 'Set review points, for example each quarter, to compare quality, timing and volume against the agreement, and agree how the programme is renewed, amended or ended.'],
  ]],
  ['h2', 'Why a suitable price is not enough'],
  ['p', 'A suitable initial price alone is not sufficient for a successful long-term supply programme. A programme also depends on a consistent specification and quality, a reliable schedule, an agreed claims procedure and continuity of supply.'],
  ['p', `Changes in agricultural supply and import demand can affect the availability of raw materials. Buyers developing recurring supply programmes should discuss continuity, permitted flexibility and periodic commercial reviews. HMV's [dated cassava market analysis](${MARKET.en}) provides an example of how supply patterns can change.`],
  ['h2', 'Long-term Agricultural Supply Discussion Checklist'],
  ['p', 'Use these questions to prepare for the first commercial discussion. It is a general reference, not a contract template.'],
  ['ul', [
    'Have we written and versioned the specification, with test methods and reference samples?',
    'Have we agreed the sampling point, the laboratory, the method and which result prevails?',
    'What monthly or periodic volume do we need, within what range, and how will each shipment be called off?',
    'Which shipment windows do we need, and how far ahead will they be confirmed?',
    'How much notice do we each need to change volume or timing? What happens if a source is short?',
    'How will price be set or reviewed over the term?',
    'Which payment method and timing, and can they change as the relationship develops?',
    'Which Incoterms rule, version and named place apply to each route?',
    'Which documents does each destination require, from whom and by when? Are the agreed terms recorded clearly?',
    'Where and when is each shipment inspected and accepted?',
    'What is the claims procedure, and how will disputes be resolved?',
    'When will we review performance, and how is the agreement renewed or ended?',
  ]],
  ['h2', 'Where HMV Global can help'],
  ['p', `HMV Global helps buyers develop recurring supply of agricultural products from Vietnam, such as [dried cassava chips](${CASSAVA.en}) for industrial use and [passion fruit](${PASSION.en}) for foodservice and distribution. Within the scope agreed for each enquiry, we clarify requirements, assess supply against them, negotiate commercial terms, coordinate the agreement and support its execution. Availability and volumes depend on the season and on sources, and are confirmed in each proposal; HMV's role and commitments are defined in each proposal and agreement.`],
  ['p', `Our team negotiates directly in Mandarin Chinese, which helps when specifications, schedules and terms need to be confirmed precisely. See [how we organise a trade](${TRADE.en}), or read [how to compare supplier quotations](${QUOTATIONS.en}) first.`],
  ['h2', 'References'],
  ['ul', [
    `[International Chamber of Commerce: Incoterms® 2020](${ICC})`,
    `[U.S. International Trade Administration: Know Your Incoterms](${ITA_INCOTERMS})`,
    `[U.S. International Trade Administration: Methods of Payment](${ITA_PAYMENT})`,
    `[Gafta: standard contracts](${GAFTA})`,
  ]],
  ['p', 'This guide is general commercial education. It is not legal advice or a contract template for a specific transaction.'],
];

const agreementsVi = [
  ['p', 'Một hợp đồng cung ứng dài hạn vận hành được khi hai bên thống nhất chương trình sẽ diễn ra thế nào qua từng tháng, chứ không chỉ lô đầu tiên giá bao nhiêu. Trước khi đàm phán giá, hãy thống nhất mười hai điểm: quy cách, cơ sở chất lượng và kiểm nghiệm, sản lượng định kỳ, lịch giao hàng, mức linh hoạt của mỗi bên, cơ chế giá, thanh toán, trách nhiệm giao hàng, chứng từ, kiểm định và nghiệm thu, cách xử lý lô hàng không phù hợp, và cách đánh giá, gia hạn hợp đồng. Giá là một trong mười hai điểm đó.'],
  ['h2', 'Mua một lô hàng và xây dựng chương trình cung ứng là hai cuộc đàm phán khác nhau'],
  ['p', 'Khi mua một lần, hai bên thống nhất một sản phẩm, một lô hàng và một bộ chứng từ. Với chương trình cung ứng, hai bên thống nhất một cách làm việc: sản lượng được xác nhận và đặt hàng từng đợt thế nào, chất lượng giữ nhất quán giữa các lô ra sao, lịch giao điều chỉnh theo mùa vụ và nhu cầu thế nào, và vướng mắc được xử lý ra sao mà không làm gián đoạn nguồn cung. Người mua cần sự chủ động trong kế hoạch chứ không chỉ cần sản phẩm; người bán dành ra một phần năng lực mà lẽ ra có thể bán cho nơi khác.'],
  ['ul', [
    ['Sản lượng:', 'một số lượng trở thành sản lượng hằng tháng hoặc định kỳ trong biên độ đã thống nhất.'],
    ['Chất lượng:', 'một lần kiểm định trở thành cơ sở thống nhất áp dụng cho mọi lô.'],
    ['Giá:', 'một mức giá trở thành cơ chế xác định hoặc xem xét lại giá theo thời gian.'],
    ['Quan hệ:', 'một giao dịch trở thành chuỗi đánh giá, điều chỉnh và gia hạn.'],
  ]],
  ['h2', 'Mười hai điểm cần thống nhất'],
  ['ol', [
    ['Quy cách sản phẩm.', 'Ghi quy cách thành văn bản, gồm các chỉ tiêu, giới hạn và phương pháp kiểm nghiệm quan trọng với mục đích sử dụng, và đánh số phiên bản. Lưu mẫu đối chứng. Khi quy cách thay đổi, sửa bằng văn bản cho các lô sau thay vì đàm phán lại từng lô.'],
    ['Cơ sở chất lượng và kiểm nghiệm.', 'Thống nhất nơi lấy mẫu, ai lấy, phòng thí nghiệm nào phân tích và kết quả nào được ưu tiên. Với một chương trình, cần thống nhất thêm tần suất kiểm nghiệm và bên chịu chi phí.'],
    ['Sản lượng định kỳ.', 'Thống nhất sản lượng hằng tháng hoặc định kỳ, biên độ được phép thay đổi và cách xác nhận, đặt hàng từng đợt. Sản lượng chưa có quy trình xác nhận và đặt hàng từng đợt mới chỉ là ý định, chưa phải kế hoạch.'],
    ['Lịch giao hàng.', 'Thống nhất khung thời gian giao hàng và thời điểm xác nhận trước. Nguồn cung nông sản đi theo mùa vụ: với sản phẩm phơi nắng như sắn lát khô chưa bóc vỏ, thời tiết ảnh hưởng đến tốc độ chuẩn bị sản lượng.'],
    ['Mức linh hoạt của nguồn cung.', 'Thống nhất mỗi bên cần báo trước bao lâu để thay đổi sản lượng hoặc lịch giao, và điều gì xảy ra khi một nguồn thiếu hàng. Nếu sử dụng nguồn xuất xứ thay thế, nguồn đó phải đáp ứng quy cách đã thống nhất và các yêu cầu áp dụng về xuất xứ, chứng từ, nhập khẩu và sản phẩm; chỉ có sự đồng ý của người mua là chưa đủ. Các sự kiện ngoài khả năng kiểm soát của hai bên cần một điều khoản mà cả hai đã thực sự đọc kỹ.'],
    ['Cơ chế giá.', 'Quyết định cách xác định giá trong thời hạn hợp đồng: cố định theo từng lô, cố định cho một giai đoạn, hoặc xem xét lại theo một tham chiếu đã thống nhất vào những thời điểm đã thống nhất. Mỗi cách chia sẻ rủi ro thị trường giữa người mua và người bán theo một kiểu khác nhau. Cơ chế quan trọng không kém con số ban đầu, vì nó quyết định điều gì xảy ra khi thị trường biến động.'],
    ['Thanh toán.', 'Thống nhất phương thức và thời hạn thanh toán cho chương trình, và việc chúng có thể thay đổi khi quan hệ phát triển hay không. Trả tiền trước, L/C, nhờ thu kèm chứng từ, ghi sổ và ký gửi phân bổ rủi ro giữa nhà xuất khẩu và nhà nhập khẩu theo những cách khác nhau, và không phương thức nào thay thế được cơ sở chất lượng và kiểm định đã thống nhất.'],
    ['Trách nhiệm giao hàng.', `Ghi rõ điều kiện Incoterms, phiên bản và địa điểm chỉ định cho từng lô hoặc từng tuyến. Incoterms phân chia chi phí, rủi ro và nghĩa vụ, nhưng không quy định giá, thanh toán, chuyển quyền sở hữu hay biện pháp xử lý hàng không phù hợp, nên hợp đồng phải quy định các nội dung này. Xem thêm [FOB và CIF khác nhau thế nào](${FOB_CIF.vi}).`],
    ['Chứng từ.', 'Xác định những chứng từ cần thiết, bên chịu trách nhiệm cung cấp và thời hạn hoàn thành. Ghi nhận rõ các điều kiện thương mại đã thống nhất và những thay đổi sau đó. Kiểm tra yêu cầu pháp lý về giao kết hợp đồng theo từng giao dịch với đơn vị tư vấn phù hợp.'],
    ['Kiểm định và nghiệm thu.', 'Thống nhất hàng được kiểm định ở đâu, khi nào, và thời điểm nào một lô được coi là đã nghiệm thu. Nếu không, cùng một lô có thể được chấp nhận khi đóng hàng nhưng bị từ chối tại nơi đến.'],
    ['Lô hàng không phù hợp.', 'Thống nhất thời hạn thông báo khiếu nại về chất lượng hoặc số lượng, cách dùng mẫu lưu và kiểm nghiệm lại độc lập, và thứ tự biện pháp xử lý: điều chỉnh giá, thay thế hoặc từ chối. Thống nhất cách giải quyết tranh chấp. Trong một số ngành hàng nông sản, các bên dùng mẫu hợp đồng chuẩn và trọng tài của hiệp hội ngành; ví dụ Gafta công bố các mẫu hợp đồng chuẩn cho thương mại ngũ cốc và thức ăn chăn nuôi. Mẫu đó có phù hợp với giao dịch của doanh nghiệp hay không do các bên và tư vấn của họ quyết định.'],
    ['Đánh giá và gia hạn.', 'Đặt các mốc đánh giá, ví dụ mỗi quý, để so sánh chất lượng, tiến độ và sản lượng với thỏa thuận, và thống nhất cách gia hạn, sửa đổi hoặc chấm dứt chương trình.'],
  ]],
  ['h2', 'Vì sao một mức giá phù hợp là chưa đủ'],
  ['p', 'Một mức giá ban đầu phù hợp chưa đủ để bảo đảm chương trình cung ứng dài hạn thành công. Chương trình còn phụ thuộc vào quy cách và chất lượng nhất quán, lịch giao ổn định, quy trình khiếu nại đã thống nhất và tính liên tục của nguồn cung.'],
  ['p', `Những biến động về nguồn cung nông sản và nhu cầu nhập khẩu có thể ảnh hưởng đến khả năng cung ứng nguyên liệu. Khi phát triển chương trình thu mua định kỳ, doanh nghiệp nên trao đổi về tính liên tục của nguồn cung, mức linh hoạt cho phép và cơ chế đánh giá điều kiện thương mại. [Bài phân tích thị trường sắn lát theo kỳ của HMV](${MARKET.vi}) là một ví dụ về sự thay đổi cơ cấu nguồn cung.`],
  ['h2', 'Bảng kiểm tra khi trao đổi cung ứng nông sản dài hạn'],
  ['p', 'Dùng các câu hỏi sau để chuẩn bị cho buổi trao đổi thương mại đầu tiên. Đây là tài liệu tham khảo chung, không phải mẫu hợp đồng.'],
  ['ul', [
    'Chúng ta đã ghi quy cách thành văn bản, có phiên bản, phương pháp kiểm nghiệm và mẫu đối chứng chưa?',
    'Đã thống nhất nơi lấy mẫu, phòng thí nghiệm, phương pháp và kết quả nào được ưu tiên chưa?',
    'Cần sản lượng hằng tháng hoặc định kỳ bao nhiêu, trong biên độ nào, xác nhận và đặt hàng từng đợt ra sao?',
    'Cần những khung giao hàng nào, xác nhận trước bao lâu?',
    'Mỗi bên cần báo trước bao lâu để thay đổi sản lượng hoặc lịch giao? Khi một nguồn thiếu hàng thì sao?',
    'Giá được xác định hoặc xem xét lại thế nào trong thời hạn hợp đồng?',
    'Phương thức và thời hạn thanh toán nào, có thay đổi khi quan hệ phát triển không?',
    'Incoterms nào, phiên bản và địa điểm chỉ định nào cho từng tuyến?',
    'Mỗi thị trường đích cần chứng từ gì, ai cung cấp, khi nào? Các điều kiện đã thống nhất đã được ghi nhận rõ chưa?',
    'Mỗi lô được kiểm định và nghiệm thu ở đâu, khi nào?',
    'Quy trình khiếu nại là gì, tranh chấp được giải quyết thế nào?',
    'Khi nào đánh giá việc thực hiện, hợp đồng được gia hạn hoặc chấm dứt ra sao?',
  ]],
  ['h2', 'HMV Global có thể hỗ trợ ở đâu'],
  ['p', `HMV Global hỗ trợ người mua phát triển nguồn cung nông sản định kỳ từ Việt Nam, như [sắn lát khô](${CASSAVA.vi}) cho sản xuất công nghiệp và [chanh dây](${PASSION.vi}) cho F&B và phân phối. Trong phạm vi được thống nhất cho từng yêu cầu, HMV làm rõ yêu cầu, đánh giá nguồn cung theo yêu cầu đó, đàm phán điều kiện thương mại, điều phối thỏa thuận và hỗ trợ thực hiện. Nguồn hàng và sản lượng phụ thuộc mùa vụ và nguồn cung, được xác nhận trong từng đề xuất; vai trò và cam kết của HMV được xác định trong từng đề xuất và thỏa thuận.`],
  ['p', `Đội ngũ HMV đàm phán trực tiếp bằng tiếng Trung, giúp xác nhận chính xác quy cách, lịch giao và điều kiện. Xem [cách HMV tổ chức một giao dịch](${TRADE.vi}), hoặc đọc trước [cách so sánh báo giá nhà cung cấp](${QUOTATIONS.vi}).`],
  ['h2', 'Nguồn tham khảo'],
  ['ul', [
    `[Phòng Thương mại Quốc tế (ICC): Incoterms® 2020](${ICC})`,
    `[Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Know Your Incoterms](${ITA_INCOTERMS})`,
    `[Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Methods of Payment](${ITA_PAYMENT})`,
    `[Gafta: các mẫu hợp đồng chuẩn](${GAFTA})`,
  ]],
  ['p', 'Bài viết mang tính giáo dục thương mại chung, không phải tư vấn pháp lý hay mẫu hợp đồng cho một giao dịch cụ thể.'],
];

const DATE = { vi: 'Tháng 12, 2026', en: 'December 2026' };
const CATEGORY = { vi: 'Kiến thức thương mại', en: 'Commercial Intelligence' };

export const commercialIntelligenceArticles = [
  {
    id: 'supplier-quotation-guide', slug: { vi: 'so-sanh-bao-gia-nha-cung-cap-nong-san', en: 'comparing-agricultural-supplier-quotations' }, iso: '2026-12-03',
    date: DATE, category: CATEGORY, pillar: 'commercial',
    cover: { kind: 'quotations', title: { vi: 'So sánh báo giá', en: 'Comparing quotations' } },
    title: { vi: 'Vì sao nhà cung cấp có giá thấp nhất chưa chắc là lựa chọn tốt nhất?', en: 'Why the Lowest Supplier Quotation Is Not Always the Best Procurement Decision' },
    description: { vi: 'So sánh báo giá nhà cung cấp nông sản trên cùng một cơ sở: quy cách, chất lượng, Incoterms, thanh toán, chứng từ và khả năng cung ứng liên tục.', en: 'Compare agricultural supplier quotations on a like-for-like basis: specification, quality basis, Incoterms, payment, documents and supply continuity.' },
    cta: { vi: 'Bạn đang so sánh báo giá nguyên liệu nông sản? Hãy chia sẻ yêu cầu trước khi đàm phán.', en: 'Comparing offers for an agricultural raw material? Share your requirements before you negotiate.' },
    lane: 'agriculture', ctaButton: { vi: 'Trao đổi nhu cầu thu mua', en: 'Discuss Your Sourcing Requirements' },
    body: { vi: quotationsVi, en: quotationsEn },
  },
  {
    id: 'supply-agreement-guide', slug: { vi: 'dam-phan-hop-dong-cung-ung-nong-san-dai-han', en: 'negotiating-long-term-agricultural-supply-agreements' }, iso: '2026-12-03',
    date: DATE, category: CATEGORY, pillar: 'commercial',
    cover: { kind: 'supply-programme', title: { vi: 'Cung ứng dài hạn', en: 'Long-term supply' } },
    title: { vi: 'Những điều doanh nghiệp cần thống nhất khi đàm phán hợp đồng cung ứng nông sản dài hạn', en: 'How to Negotiate a Long-Term Agricultural Supply Agreement' },
    description: { vi: 'Những điều cần thống nhất trong hợp đồng cung ứng nông sản dài hạn: quy cách, sản lượng, lịch giao, cơ chế giá, thanh toán, chất lượng và khiếu nại.', en: 'What to agree in a long-term agricultural supply agreement: specification, volumes, schedule, pricing mechanism, payment, quality and claims.' },
    cta: { vi: 'Bạn đang lên kế hoạch cung ứng nông sản định kỳ? Hãy cùng trao đổi cách chương trình sẽ vận hành.', en: "Planning a recurring supply of an agricultural raw material? Let's discuss how the programme would work." },
    lane: 'agriculture', ctaButton: { vi: 'Trao đổi chương trình cung ứng', en: 'Discuss a Supply Programme' },
    body: { vi: agreementsVi, en: agreementsEn },
  },
];
