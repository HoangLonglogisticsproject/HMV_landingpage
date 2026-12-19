// Commercial Intelligence (PR #49): two general educational guides, EN and VI, appended to HMV Insights after the trade
// intelligence guides (data/articles/articles.js). They help a buyer compare supplier quotations and prepare a long-term supply
// agreement; they state no HMV price, margin, pricing method, negotiation tactic, customer or supply commitment, and the
// worked comparison is hypothetical. External references are public sources each opened and read for the claim they
// support (tradeIntelligenceArticles.test.js / commercialIntelligenceArticles.test.js SOURCES). Organization as author.
// Each body is Markdown text, one per language (features/articles/bundled.js `fromMarkdown`: "## " and "### " headings,
// "> " quotes, "1. " and "- " lists whose items may open with a **bold lead**, paragraphs, inline links `[text](path)`,
// `**bold**` and `*italic*`, and "::name" lines where a component stands), the words of the guide rather than a structure of
// blocks. The quotation guide (PR #50) has the hypothetical comparison as a table (`::quotation-example`,
// data/articles/quotationExample.js: the figures in its sentences are read from there, so text and table cannot disagree) and the
// download card of its checklist (`::resource-download`, data/articles/resources.js). `image`
// names the owner's editorial illustration (features/articles/bundled.js IMAGES): AI-generated, shown whole with a caption
// saying so, not documentary evidence.
import { MARKET_ARTICLE } from '../cassava/cassavaChinaMarket.js';
import { quotationFacts as q } from './quotationExample.js';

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

const quotationsEn = `
Suppose you hold two quotations for dried cassava chips. Supplier A is quoting ${q.gap} USD per tonne less than Supplier B. But once freight, payment terms and the other costs that fall outside the quoted price are counted, the lower unit price is not necessarily the lower cost.

The gap on the unit price is real, but it is not the whole story. The rest sits in what a unit price does not show: specification, inspection, delivery, payment and how problems are handled. This guide goes through ten points, with a hypothetical example showing how a ${q.gap} USD gap can narrow once the conditions are made explicit. Dried cassava chips and passion fruit serve as examples; the questions apply to many other agricultural products.

## Why two quotations for the "same product" may not be comparable

A quotation is a package of commercial conditions, not just a number. Two suppliers quoting "dried cassava chips" may be working from different moisture limits, laboratories, delivery points and payment terms. Those differences are already built into the unit price, so comparing unit prices alone hides them.

This matters most for agricultural raw materials, where quality varies from lot to lot and season to season. An offer for dried cassava chips quoted on one starch and moisture basis is a different commercial offer from one quoted on another basis, even when both are called "dried cassava chips".

## If you only have time to ask three questions

1. **Quality:** Who takes the sample, where, which laboratory analyses it, and which result prevails if the figures at loading and at destination differ?
2. **Delivery:** Which Incoterms rule, exactly which named place, and what do freight, surcharges and insurance include?
3. **Payment:** Which method, and how long must I fund the goods before receiving them?

These three cover the items that can change a comparison the most. The other seven points also need to be clear, but if you only have ten minutes, start here.

## Ten points to align before comparing prices

Each point below comes with a question you can send straight to the supplier.

### Group 1. Goods: what exactly are you buying?

**1. Product specification.** The product form, grade and specification should be written down, not implied. For [dried cassava chips](${CASSAVA.en}), that means the parameters your process depends on: starch, moisture, fibre, ash and sand. For fresh [passion fruit](${PASSION.en}), it means variety, size, ripeness and packing. If one supplier quotes against your specification and another against its own standard, the prices cannot be compared yet.

> *Ask: Is the product described against our written specification, with the same parameters and limits?*

**2. Quality and inspection basis.** The analysis of one sample describes that sample, not every future shipment. So find out who takes the sample, whether at loading or at destination, which laboratory analyses it and with which method, then agree in advance which result prevails if the two differ. The [dried cassava chips quality guide](${QUALITY.en}) explains the parameters buyers usually discuss.

> *Ask: Who samples, where, with which laboratory and method, and which result prevails?*

**3. Quantity and tolerance.** Check the unit, the weight basis (shipped weight or landed weight) and the tolerance in either direction. A lower price on a smaller committed quantity, or with a wide tolerance, can leave part of your requirement uncovered.

> *Ask: What are the unit, the weight basis and the permitted tolerance?*

### Group 2. Delivery: how does the cargo reach you?

**4. Incoterms rule and named place.** FOB at a Vietnamese port and CIF at a destination port are different offers, not different prices for the same offer. Write down the Incoterms version and the exact named place. Incoterms rules allocate costs, risks and tasks between seller and buyer, but they do not set the price or the payment method, decide when ownership passes, or deal with goods that do not conform; those belong in the contract. Who pays for carriage and who bears the risk of loss or damage are also separate questions: each rule sets its own point of delivery and the point where risk passes to the buyer, so a seller paying the freight does not mean the seller carries the risk until the goods reach the destination port. The [FOB and CIF guide](${FOB_CIF.en}) explains the difference.

> *Ask: Which Incoterms rule, which version, and which exact named place?*

**5. Freight and insurance scope.** Where the seller arranges carriage, check what the freight covers, which surcharges are excluded, and whether cargo insurance is included, on what terms and for whose benefit. CFR does not itself require the seller to arrange cargo insurance, so insurance should be reviewed as a separate item. Where you arrange freight yourself, obtain your own freight quotation before comparing.

> *Ask: What does freight include and exclude, which surcharges may apply, and who arranges the insurance?*

**6. Delivery schedule.** A price is tied to a shipment period. Compare when each supplier can ship, whether partial shipments are allowed and how the season affects availability. An offer that cannot meet your production calendar carries a cost that does not appear in the price.

> *Ask: When exactly can the goods be shipped, and are partial shipments allowed?*

**7. Document responsibilities.** List which documents each supplier will provide, and when. The documents required vary by product, origin, destination and agreement. Typical examples are the commercial invoice, packing list, transport document, certificate of origin, phytosanitary certificate, analysis certificate and anything the destination requires, but not every one is mandatory in every transaction. Missing or late documents can delay clearance and add port and container charges; see the guide to [demurrage, detention and storage](${CHARGES.en}).

> *Ask: Which documents, issued by whom, and by when?*

### Group 3. Money and risk: what happens when things do not go to plan?

**8. Payment terms.** Ask the supplier about the payment method, timing, milestones and who bears bank charges. Payment terms move risk and working capital between buyer and seller: cash in advance, letters of credit, documentary collections, open account and consignment each balance that risk differently, and none of them replaces an agreed quality and inspection basis. Your own financing cost is yours to assess separately: a lower price that requires full prepayment can be the weaker offer next to a higher price on documentary terms, depending on your cost of funds and your risk.

> *Ask: What are the payment method, timing and milestones, and who bears the bank charges?*

**9. Supply continuity.** Ask whether the supplier can repeat the offer next month and the month after, from which origins, and what happens when one source is short. In January–September 2026, [China's dried cassava chip imports shifted sharply between supplying countries](${MARKET.en}), a reminder that continuity can matter as much as price.

> *Ask: Can you repeat this offer, and from which origins?*

**10. Non-conforming goods.** Agree how a quality or quantity problem will be handled before it happens: the notice period, retained reference samples, independent re-testing, and whether the remedy is a price adjustment, replacement or rejection. An unclear claims procedure can increase uncertainty and the risk of disputes.

> *Ask: What are the notice period, the re-testing procedure and the remedy?*

**One more question, for all ten points:** How long is the quotation valid, and what can change before both sides confirm it?

## Costs that do not appear in the unit price

Once the offers are on a comparable basis, list the costs each one leaves to you. They depend on the trade, but usually include:

- Freight, surcharges and insurance not included in the quotation.
- Port and terminal charges at origin and destination, and container charges if collection is delayed.
- Import duties and taxes, which depend on the product's classification, its origin and the importing country's rules. Check them against the official tariff of the importing country or with a licensed customs broker; this guide does not calculate them.
- Inspection, sampling and laboratory fees.
- The cost of financing the payment terms.
- Quality-related costs: re-sorting, downgrading, rejected lots and the time spent resolving claims.
- The cost of a late or missed shipment to your own production or sales plan.

You do not need a formula. Writing these items next to each offer makes it easier to see which quotation is really lower and which only looks lower.

## Example: how a ${q.gap} USD gap narrows

The two offers below are hypothetical. They are not HMV quotations, current commodity prices or forecasts; the example only shows how a comparison changes once its conditions are visible. Assume both offers have the same product specification, quantity, shipment window and destination port, for a factory that needs dried cassava chips delivered steadily every month.

- **Offer A:** FOB origin port, lower unit price; quality analysed by the supplier's own laboratory at loading; full payment in advance; one shipment; no written claims procedure.
- **Offer B:** CFR destination port, unit price ${q.gap} USD higher; the seller arranges the freight to the destination port, while insurance is arranged by the buyer because CFR does not itself require the seller to insure the cargo; sample analysed by an independent laboratory both parties agreed; letter of credit; monthly shipments; written claims procedure.

::quotation-example

Offer A's unit price is ${q.gap} USD per tonne lower, but the items outside the unit price narrow the gap: the buyer pays the ocean freight; payment fees and financing are higher because of full prepayment; and the assumed inspection and handling costs are higher because quality is confirmed only by the supplier's own laboratory at loading and there is no written claims procedure. These are illustrative assumptions, not a description of any real supplier.

Under these assumptions, Offer A totals ${q.totalA} USD per tonne and Offer B ${q.totalB}: A is ${q.gap} USD lower on the unit price but ${q.difference} USD higher once the items outside it are added, and that is before counting that A ships only once and has no written claims procedure.

This does not mean B is always better. The result depends on the assumed additional inspection and handling costs. If A does not incur its own ${q.inspectionA} USD of them, for instance because you buy once from a supplier you have worked with for years and check the goods yourself on arrival, and every other assumption stays the same, A totals ${q.alternativeA}; B keeps its own ${q.inspectionB} USD and stays at ${q.totalB}, so A is ${q.alternativeDifference} USD lower. If neither offer incurs its own assumed inspection and handling costs, A totals ${q.alternativeA} and B ${q.alternativeB}: A is ${q.alternativeBothDifference} USD lower. For a factory that needs steady monthly supply, B may have the advantage in delivery schedule and claims procedure. What matters is that both offers are placed on the same table of conditions before you choose.

## Five signs to ask more questions

- The price is clearly lower, but the quotation has no written specification.
- The supplier accepts only its own laboratory, or keeps no retained reference sample.
- Full prepayment is required from the very first transaction.
- There is no written claims procedure.
- The quotation shows no validity period, or a very short one.

These signs do not show that a supplier is a problem. But each one is a reason to ask more before you commit.

## A checklist for reviewing each quotation

The questions in this guide are collected in an Excel checklist, with columns for two suppliers' answers and a status for each point. It is a general reference, not a cost calculator or a supplier scoring tool.

::resource-download

## Where HMV Global can help

HMV Global organises agricultural trade from Vietnam. Within the scope agreed for each enquiry, we help clarify your purchase requirement, discuss specifications, assess whether available supply can meet them, align what a quotation covers, negotiate commercial terms and coordinate the contract and its execution. Our team also negotiates directly in Mandarin Chinese. HMV's role, responsibilities and delivery commitments are defined in each proposal and agreement.

See [how we organise a trade](${TRADE.en}), or start from [dried cassava chips](${CASSAVA.en}) or [passion fruit](${PASSION.en}).

## References

- [International Chamber of Commerce: Incoterms® 2020](${ICC})
- [U.S. International Trade Administration: Know Your Incoterms](${ITA_INCOTERMS})
- [U.S. International Trade Administration: Methods of Payment](${ITA_PAYMENT})
- [China's dried cassava chips imports, January–September 2026, with original sources](${MARKET.en})

This guide is general commercial education. It is not legal, tax or customs advice for a specific transaction.
`;

const quotationsVi = `
Giả sử bạn đang có hai báo giá sắn lát khô. Nhà cung cấp A chào thấp hơn B ${q.gap} USD/tấn. Nhưng khi tính thêm cước vận chuyển, điều kiện thanh toán và các khoản chi phí phát sinh, phương án có đơn giá thấp hơn chưa chắc là phương án tiết kiệm hơn.

Khoản chênh trên đơn giá là có thật, nhưng chưa phải toàn bộ câu chuyện. Phần còn lại nằm ở những điều đơn giá không hiển thị: quy cách, kiểm định, giao nhận, thanh toán và cách xử lý khi có sự cố. Bài viết đi qua mười điểm đó, kèm một ví dụ giả định cho thấy khoản chênh ${q.gap} USD có thể thu hẹp thế nào khi các điều kiện được làm rõ. Sắn lát khô và chanh dây chỉ là hai ví dụ; các câu hỏi này áp dụng cho nhiều loại nông sản khác.

## Vì sao hai báo giá “cùng sản phẩm” vẫn chưa so sánh được

Mỗi báo giá là một gói điều kiện thương mại, không chỉ là một con số. Hai nhà cung cấp cùng chào “sắn lát khô” có thể đang dựa trên giới hạn độ ẩm, phòng thí nghiệm, điểm giao hàng và điều kiện thanh toán khác nhau. Những khác biệt đó đã nằm sẵn trong đơn giá, nên nếu chỉ so đơn giá, bạn sẽ không nhìn thấy chúng.

Với nông sản, điều này càng rõ vì chất lượng thay đổi theo lô và theo mùa. Một báo giá sắn lát khô theo một cơ sở tinh bột và độ ẩm là một đề xuất thương mại khác với báo giá theo cơ sở khác, dù cả hai cùng mang tên “sắn lát khô”.

## Nếu chỉ có thời gian hỏi ba câu

1. **Chất lượng:** Ai lấy mẫu, lấy ở đâu, phòng thí nghiệm nào phân tích, và kết quả nào được ưu tiên khi số liệu ở nơi đóng hàng và nơi đến khác nhau?
2. **Giao hàng:** Incoterms nào, địa điểm chỉ định chính xác ở đâu, và cước, phụ phí, bảo hiểm đã gồm những gì?
3. **Thanh toán:** Phương thức nào, và tôi phải ứng vốn bao lâu trước khi nhận hàng?

Ba câu này chạm vào những khoản có thể làm chênh lệch giá thay đổi nhiều nhất. Bảy điểm còn lại cũng cần rõ, nhưng nếu chỉ có mười phút, hãy bắt đầu từ đây.

## Mười điểm cần thống nhất trước khi so giá

Mỗi điểm dưới đây kèm một câu hỏi bạn có thể gửi thẳng cho nhà cung cấp.

### Nhóm 1. Hàng hóa: bạn đang mua chính xác cái gì?

**1. Quy cách sản phẩm.** Dạng sản phẩm, phân hạng và quy cách phải được ghi thành văn bản, không chỉ ngầm hiểu. Với [sắn lát khô](${CASSAVA.vi}), đó là các chỉ tiêu mà quy trình sản xuất của bạn phụ thuộc vào: tinh bột, độ ẩm, xơ, tro và cát sạn. Với [chanh dây](${PASSION.vi}) tươi, đó là giống, kích cỡ, độ chín và quy cách đóng gói. Nếu một bên chào theo quy cách của bạn còn bên kia theo tiêu chuẩn riêng của họ, hai mức giá chưa thể so sánh.

> *Hỏi: Sản phẩm có được mô tả theo quy cách bằng văn bản của chúng tôi, cùng chỉ tiêu và giới hạn không?*

**2. Cơ sở chất lượng và kiểm định.** Kết quả phân tích một mẫu chỉ mô tả mẫu đó, không phải mọi lô hàng sau này. Vì vậy cần biết ai lấy mẫu, lấy khi đóng hàng hay tại nơi đến, phòng thí nghiệm nào phân tích và theo phương pháp nào, rồi thống nhất trước kết quả nào được ưu tiên nếu số liệu ở hai nơi khác nhau. [Hướng dẫn chất lượng sắn lát khô](${QUALITY.vi}) giải thích các chỉ tiêu người mua thường trao đổi.

> *Hỏi: Ai lấy mẫu, ở đâu, phòng thí nghiệm và phương pháp nào, kết quả nào được ưu tiên?*

**3. Số lượng và dung sai.** Kiểm tra đơn vị tính, cơ sở trọng lượng (trọng lượng khi xếp hàng hay khi dỡ hàng) và dung sai ở cả hai chiều. Giá thấp hơn nhưng số lượng cam kết ít hơn, hoặc dung sai rộng, có thể khiến một phần nhu cầu của bạn không được đáp ứng.

> *Hỏi: Đơn vị, cơ sở trọng lượng và dung sai là gì?*

### Nhóm 2. Giao nhận: hàng đến tay bạn bằng cách nào?

**4. Incoterms và địa điểm chỉ định.** FOB tại một cảng Việt Nam và CIF tại cảng đến là hai phương án khác nhau, không phải hai mức giá của cùng một phương án. Hãy ghi rõ phiên bản Incoterms và địa điểm chỉ định chính xác. Incoterms phân chia chi phí, rủi ro và nghĩa vụ giữa người bán và người mua, nhưng không quy định giá, phương thức thanh toán, thời điểm chuyển quyền sở hữu hay cách xử lý hàng không phù hợp; những nội dung đó thuộc về hợp đồng. Ai trả cước và ai chịu rủi ro hư hại, mất mát cũng là hai câu hỏi khác nhau: mỗi điều kiện quy định riêng điểm giao hàng và thời điểm rủi ro chuyển sang người mua, nên người bán trả cước chưa có nghĩa là người bán chịu rủi ro cho đến khi hàng đến cảng đích. Xem thêm [FOB và CIF khác nhau thế nào](${FOB_CIF.vi}).

> *Hỏi: Incoterms nào, phiên bản nào, địa điểm chỉ định chính xác ở đâu?*

**5. Phạm vi cước và bảo hiểm.** Khi người bán thuê phương tiện vận tải, hãy kiểm tra cước gồm những gì, phụ phí nào bị loại trừ, và bảo hiểm hàng hóa có được bao gồm không, theo điều kiện nào, ai là người được hưởng. Điều kiện CFR tự nó không yêu cầu người bán mua bảo hiểm, nên bảo hiểm cần được xem xét như một khoản riêng. Khi bạn tự thuê vận tải, hãy lấy báo giá cước riêng trước khi so sánh.

> *Hỏi: Cước đã gồm những gì, loại trừ những gì, khoản nào có thể bị tính phụ phí, bảo hiểm do ai bố trí?*

**6. Lịch giao hàng.** Mỗi mức giá gắn với một thời gian giao hàng. Hãy so sánh khi nào mỗi bên có thể giao, có cho phép giao từng phần không và mùa vụ ảnh hưởng thế nào đến nguồn hàng. Một phương án không đáp ứng được lịch sản xuất của bạn có chi phí không thể hiện trong giá.

> *Hỏi: Thời gian giao hàng cụ thể là khi nào, có được giao từng phần không?*

**7. Trách nhiệm chứng từ.** Liệt kê mỗi nhà cung cấp sẽ cung cấp chứng từ nào và khi nào. Chứng từ cần có thay đổi theo sản phẩm, nơi đi, nơi đến và thỏa thuận. Các ví dụ thường gặp là hóa đơn thương mại, phiếu đóng gói, chứng từ vận tải, giấy chứng nhận xuất xứ, giấy chứng nhận kiểm dịch thực vật, chứng thư phân tích và các chứng từ thị trường đích yêu cầu, nhưng không phải chứng từ nào cũng bắt buộc trong mọi giao dịch. Chứng từ thiếu hoặc chậm có thể làm chậm thông quan và phát sinh phí tại cảng; xem [phí DEM, DET và Storage](${CHARGES.vi}).

> *Hỏi: Những chứng từ nào, do ai phát hành, khi nào có?*

### Nhóm 3. Tiền và rủi ro: chuyện gì xảy ra khi mọi thứ không như kế hoạch?

**8. Điều kiện thanh toán.** Hãy hỏi nhà cung cấp về phương thức, thời hạn, các mốc thanh toán và bên chịu phí ngân hàng. Điều kiện thanh toán dịch chuyển rủi ro và vốn lưu động giữa người mua và người bán: trả tiền trước, thư tín dụng (L/C), nhờ thu kèm chứng từ, ghi sổ và ký gửi phân bổ rủi ro theo những cách khác nhau, và không phương thức nào thay thế được cơ sở chất lượng và kiểm định đã thống nhất. Chi phí vốn là chi phí của riêng bạn nên cần được đánh giá riêng: một mức giá thấp hơn nhưng yêu cầu trả trước toàn bộ có thể kém lợi hơn một mức giá cao hơn thanh toán theo chứng từ, tùy chi phí vốn và rủi ro của bạn.

> *Hỏi: Phương thức, thời hạn, các mốc thanh toán và bên chịu phí ngân hàng là gì?*

**9. Khả năng cung ứng liên tục.** Hỏi nhà cung cấp có thể lặp lại đề xuất trong tháng sau và các tháng tiếp theo không, từ những nguồn nào, và điều gì xảy ra khi một nguồn thiếu hàng. Trong 9 tháng đầu năm 2026, [cơ cấu nguồn cung sắn lát nhập khẩu của Trung Quốc thay đổi mạnh giữa các nước](${MARKET.vi}), cho thấy tính liên tục của nguồn cung có thể quan trọng không kém giá.

> *Hỏi: Nhà cung cấp có lặp lại được phương án này không, từ những nguồn nào?*

**10. Cách xử lý hàng không phù hợp.** Hãy thống nhất trước khi sự cố xảy ra: thời hạn thông báo, mẫu lưu đối chứng, kiểm nghiệm lại độc lập, và biện pháp là điều chỉnh giá, thay thế hay từ chối nhận hàng. Quy trình khiếu nại không rõ ràng có thể làm tăng bất định và nguy cơ tranh chấp.

> *Hỏi: Thời hạn thông báo, quy trình kiểm nghiệm lại và biện pháp xử lý là gì?*

**Một câu hỏi nữa, áp dụng cho cả mười điểm:** Báo giá có hiệu lực bao lâu, và điều gì có thể thay đổi trước khi hai bên xác nhận?

## Những chi phí không nằm trong đơn giá

Khi các báo giá đã ở trên cơ sở tương đương, hãy ghi ra những chi phí mà mỗi phương án để lại cho bạn. Tùy giao dịch, chúng thường gồm:

- Cước, phụ phí và bảo hiểm chưa có trong báo giá.
- Phí cảng và bến bãi tại nơi đi, nơi đến, và phí container nếu nhận hàng chậm.
- Thuế nhập khẩu và các loại thuế khác, phụ thuộc mã phân loại, xuất xứ và quy định của nước nhập khẩu. Hãy đối chiếu biểu thuế chính thức hoặc hỏi đại lý hải quan có thẩm quyền; bài viết này không tính thuế.
- Phí giám định, lấy mẫu và phân tích.
- Chi phí vốn theo điều kiện thanh toán.
- Chi phí liên quan đến chất lượng: phân loại lại, hạ cấp, lô bị từ chối và thời gian xử lý khiếu nại.
- Thiệt hại cho kế hoạch sản xuất hoặc kinh doanh khi lô hàng giao chậm hoặc không giao.

Bạn không cần công thức phức tạp. Ghi các khoản này cạnh từng báo giá giúp thấy rõ hơn báo giá nào thực sự thấp hơn và báo giá nào chỉ trông thấp hơn.

## Ví dụ: khoản chênh ${q.gap} USD thu hẹp như thế nào

Hai phương án dưới đây là giả định. Đây không phải báo giá của HMV, không phải giá hàng hóa hiện hành hay dự báo; ví dụ chỉ cho thấy việc so sánh thay đổi ra sao khi các điều kiện được làm rõ. Giả sử cả hai phương án có cùng quy cách sản phẩm, số lượng, khung thời gian giao hàng và cảng đến, cho một nhà máy cần sắn lát khô giao đều hằng tháng.

- **Phương án A:** FOB cảng xuất, đơn giá thấp hơn; chất lượng do phòng thí nghiệm của chính nhà cung cấp phân tích khi đóng hàng; trả trước toàn bộ; giao một đợt; không có quy trình khiếu nại bằng văn bản.
- **Phương án B:** CFR cảng đến, đơn giá cao hơn ${q.gap} USD; người bán thuê vận tải đến cảng đến, còn bảo hiểm do người mua bố trí vì điều kiện CFR tự nó không yêu cầu người bán mua bảo hiểm hàng hóa; mẫu do phòng thí nghiệm độc lập mà hai bên cùng chọn phân tích; thanh toán bằng L/C; giao hằng tháng; có quy trình khiếu nại bằng văn bản.

::quotation-example

Đơn giá của A thấp hơn ${q.gap} USD/tấn, nhưng các khoản nằm ngoài đơn giá làm khoảng chênh này thu hẹp: người mua trả cước biển; phí thanh toán và chi phí vốn cao hơn vì trả trước toàn bộ; chi phí kiểm định và xử lý bổ sung giả định cao hơn vì chất lượng chỉ do phòng thí nghiệm của nhà cung cấp xác nhận khi đóng hàng và không có quy trình khiếu nại bằng văn bản. Đây là các giả định minh họa, không mô tả một nhà cung cấp cụ thể nào.

Theo các giả định này, tổng chi phí minh họa của A là ${q.totalA} USD/tấn và của B là ${q.totalB} USD/tấn: A thấp hơn B ${q.gap} USD trên đơn giá nhưng cao hơn B ${q.difference} USD/tấn khi cộng các khoản ngoài đơn giá, chưa tính việc A chỉ giao một đợt và không có quy trình khiếu nại bằng văn bản.

Điều này không có nghĩa B luôn tốt hơn. Kết quả phụ thuộc vào các khoản chi phí kiểm định và xử lý bổ sung giả định. Nếu A không phát sinh khoản ${q.inspectionA} USD/tấn của riêng mình, chẳng hạn khi bạn mua một lần từ nhà cung cấp đã làm việc nhiều năm và tự kiểm hàng khi nhận, và các giả định khác giữ nguyên, tổng chi phí minh họa của A là ${q.alternativeA} USD/tấn; B vẫn giữ khoản ${q.inspectionB} USD/tấn của riêng mình nên vẫn là ${q.totalB} USD/tấn, tức A thấp hơn ${q.alternativeDifference} USD/tấn. Nếu cả hai phương án đều không phát sinh chi phí kiểm định và xử lý bổ sung giả định của riêng mình, tổng chi phí minh họa của A là ${q.alternativeA} USD/tấn và của B là ${q.alternativeB} USD/tấn, tức A thấp hơn ${q.alternativeBothDifference} USD/tấn. Với nhà máy cần nguồn đều hằng tháng, B có thể có lợi thế ở lịch giao và quy trình khiếu nại. Điều quan trọng là cả hai phương án được đặt trên cùng một bảng điều kiện trước khi chọn.

## Năm dấu hiệu nên hỏi kỹ hơn

- Giá thấp hơn rõ rệt nhưng báo giá không có quy cách bằng văn bản.
- Nhà cung cấp chỉ chấp nhận phòng thí nghiệm của chính họ, hoặc không giữ mẫu lưu đối chứng.
- Yêu cầu trả trước toàn bộ ngay từ lần giao dịch đầu tiên.
- Không có quy trình khiếu nại bằng văn bản.
- Báo giá không ghi thời hạn hiệu lực, hoặc hiệu lực rất ngắn.

Các dấu hiệu này không chứng minh nhà cung cấp có vấn đề. Nhưng mỗi dấu hiệu đều là lý do để hỏi thêm trước khi chốt.

## Checklist để rà soát từng báo giá

Các câu hỏi trong bài được tổng hợp thành một checklist Excel, có cột ghi câu trả lời của hai nhà cung cấp và trạng thái làm rõ của từng điểm. Đây là tài liệu tham khảo chung, không phải công cụ tính chi phí hay chấm điểm nhà cung cấp.

::resource-download

## HMV Global có thể hỗ trợ ở đâu

HMV Global tổ chức giao dịch nông sản từ Việt Nam. Trong phạm vi được thống nhất cho từng yêu cầu, HMV giúp làm rõ yêu cầu mua hàng, trao đổi quy cách, đánh giá khả năng nguồn hàng đáp ứng, thống nhất phạm vi báo giá, đàm phán điều kiện thương mại, điều phối hợp đồng và thực hiện giao dịch. Đội ngũ HMV cũng đàm phán trực tiếp bằng tiếng Trung. Vai trò, trách nhiệm và cam kết giao nhận của HMV được xác định trong từng đề xuất và thỏa thuận.

Xem [cách HMV tổ chức một giao dịch](${TRADE.vi}), hoặc bắt đầu từ [sắn lát khô](${CASSAVA.vi}) hay [chanh dây](${PASSION.vi}).

## Nguồn tham khảo

- [Phòng Thương mại Quốc tế (ICC): Incoterms® 2020](${ICC})
- [Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Know Your Incoterms](${ITA_INCOTERMS})
- [Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Methods of Payment](${ITA_PAYMENT})
- [Nhập khẩu sắn lát khô của Trung Quốc 9 tháng 2026, kèm nguồn gốc](${MARKET.vi})

Bài viết mang tính giáo dục thương mại chung, không phải tư vấn pháp lý, thuế hay hải quan cho một giao dịch cụ thể.
`;

const agreementsEn = `
A long-term supply agreement works when both sides agree how the programme will run month after month, not only what the first shipment costs. Before negotiating price, agree twelve things: the specification, the quality basis and testing, periodic volumes, the delivery schedule, how much flexibility each side has, the pricing mechanism, payment, delivery responsibilities, documents, inspection and acceptance, how non-conforming shipments are handled, and how the agreement is reviewed and renewed. Price is one of the twelve.

## A single shipment and a supply programme are different negotiations

In a single purchase, the parties agree one product, one shipment and one set of documents. In a supply programme, they agree a way of working: how volumes are called off, how quality stays consistent from lot to lot, how the schedule adapts to the season and to demand, and how problems are settled without stopping supply. The buyer is buying predictability as well as product; the supplier is committing capacity it could sell elsewhere.

- **Volume:** one quantity becomes a monthly or periodic volume within an agreed range.
- **Quality:** one inspection becomes a consistent basis applied to every lot.
- **Price:** one price becomes a mechanism for setting or reviewing price over time.
- **Relationship:** one transaction becomes a series of reviews, adjustments and renewals.

## Twelve points to agree

1. **Product specification.** Write the specification down, with the parameters, limits and test methods that matter for your use, and give it a version number. Keep reference samples. When the specification changes, change it in writing for future shipments rather than renegotiating lot by lot.
2. **Quality basis and testing.** Agree where samples are taken, by whom, which laboratory analyses them and which result prevails. For a programme, also agree how often testing takes place and who pays for it.
3. **Periodic volume.** Agree the monthly or periodic volume, the range within which it can move and how each shipment is called off. A volume without a call-off procedure is an intention, not a plan.
4. **Delivery schedule.** Agree shipment windows and how far in advance they are confirmed. Agricultural supply follows the season: for products dried in the sun, such as unpeeled sun-dried cassava chips, the weather affects how quickly volume can be prepared.
5. **Supply flexibility.** Agree how much notice each side needs to change volume or timing, and what happens when a source is short. If alternative origins are to be used, they must meet the agreed specification and the applicable origin, documentation, import and product requirements; the buyer's consent alone is not sufficient. Events beyond either party's control need a clause both sides have actually read.
6. **Pricing mechanism.** Decide how price is set over the term: fixed for each shipment, fixed for a period, or reviewed against an agreed reference at agreed intervals. Each approach shares market risk differently between buyer and seller. The mechanism matters as much as the opening number, because it decides what happens when the market moves.
7. **Payment arrangements.** Agree the payment method and timing for the programme, and whether they can change as the relationship develops. Cash in advance, letters of credit, documentary collections, open account and consignment each balance risk differently between exporter and importer, and none of them replaces an agreed quality and inspection basis.
8. **Delivery responsibilities.** State the Incoterms rule, its version and the named place for each shipment or route. Incoterms rules allocate costs, risks and tasks, but they do not deal with price, payment, transfer of ownership or remedies for non-conforming goods, so the agreement has to. The [FOB and CIF guide](${FOB_CIF.en}) explains two common rules.
9. **Documentation.** Confirm which documents are required, who is responsible for providing them and when they must be available. Record agreed commercial terms and subsequent changes clearly. Verify the applicable legal and contract-formation requirements for each transaction with appropriate legal advisers.
10. **Inspection and acceptance.** Agree where and when goods are inspected, and at what point a shipment counts as accepted. Without this, the same lot can be accepted at loading and rejected at destination.
11. **Non-conforming shipments.** Agree the notice period for quality or quantity claims, how retained samples and independent re-testing are used, and the order of remedies: price adjustment, replacement or rejection. Agree how disputes will be resolved. In some agricultural trades, parties use the standard contract forms and arbitration of a trade association; Gafta, for example, publishes standard forms for the grain and feed trade. Whether such a form suits your trade is for the parties and their advisers to decide.
12. **Review and renewal.** Set review points, for example each quarter, to compare quality, timing and volume against the agreement, and agree how the programme is renewed, amended or ended.

## Why a suitable price is not enough

A suitable initial price alone is not sufficient for a successful long-term supply programme. A programme also depends on a consistent specification and quality, a reliable schedule, an agreed claims procedure and continuity of supply.

Changes in agricultural supply and import demand can affect the availability of raw materials. Buyers developing recurring supply programmes should discuss continuity, permitted flexibility and periodic commercial reviews. HMV's [dated cassava market analysis](${MARKET.en}) provides an example of how supply patterns can change.

## Long-term Agricultural Supply Discussion Checklist

Use these questions to prepare for the first commercial discussion. It is a general reference, not a contract template.

- Have we written and versioned the specification, with test methods and reference samples?
- Have we agreed the sampling point, the laboratory, the method and which result prevails?
- What monthly or periodic volume do we need, within what range, and how will each shipment be called off?
- Which shipment windows do we need, and how far ahead will they be confirmed?
- How much notice do we each need to change volume or timing? What happens if a source is short?
- How will price be set or reviewed over the term?
- Which payment method and timing, and can they change as the relationship develops?
- Which Incoterms rule, version and named place apply to each route?
- Which documents does each destination require, from whom and by when? Are the agreed terms recorded clearly?
- Where and when is each shipment inspected and accepted?
- What is the claims procedure, and how will disputes be resolved?
- When will we review performance, and how is the agreement renewed or ended?

## Where HMV Global can help

HMV Global helps buyers develop recurring supply of agricultural products from Vietnam, such as [dried cassava chips](${CASSAVA.en}) for industrial use and [passion fruit](${PASSION.en}) for foodservice and distribution. Within the scope agreed for each enquiry, we clarify requirements, assess supply against them, negotiate commercial terms, coordinate the agreement and support its execution. Availability and volumes depend on the season and on sources, and are confirmed in each proposal; HMV's role and commitments are defined in each proposal and agreement.

Our team negotiates directly in Mandarin Chinese, which helps when specifications, schedules and terms need to be confirmed precisely. See [how we organise a trade](${TRADE.en}), or read [how to compare supplier quotations](${QUOTATIONS.en}) first.

## References

- [International Chamber of Commerce: Incoterms® 2020](${ICC})
- [U.S. International Trade Administration: Know Your Incoterms](${ITA_INCOTERMS})
- [U.S. International Trade Administration: Methods of Payment](${ITA_PAYMENT})
- [Gafta: standard contracts](${GAFTA})

This guide is general commercial education. It is not legal advice or a contract template for a specific transaction.
`;

const agreementsVi = `
Một hợp đồng cung ứng dài hạn vận hành được khi hai bên thống nhất chương trình sẽ diễn ra thế nào qua từng tháng, chứ không chỉ lô đầu tiên giá bao nhiêu. Trước khi đàm phán giá, hãy thống nhất mười hai điểm: quy cách, cơ sở chất lượng và kiểm nghiệm, sản lượng định kỳ, lịch giao hàng, mức linh hoạt của mỗi bên, cơ chế giá, thanh toán, trách nhiệm giao hàng, chứng từ, kiểm định và nghiệm thu, cách xử lý lô hàng không phù hợp, và cách đánh giá, gia hạn hợp đồng. Giá là một trong mười hai điểm đó.

## Mua một lô hàng và xây dựng chương trình cung ứng là hai cuộc đàm phán khác nhau

Khi mua một lần, hai bên thống nhất một sản phẩm, một lô hàng và một bộ chứng từ. Với chương trình cung ứng, hai bên thống nhất một cách làm việc: sản lượng được xác nhận và đặt hàng từng đợt thế nào, chất lượng giữ nhất quán giữa các lô ra sao, lịch giao điều chỉnh theo mùa vụ và nhu cầu thế nào, và vướng mắc được xử lý ra sao mà không làm gián đoạn nguồn cung. Người mua cần sự chủ động trong kế hoạch chứ không chỉ cần sản phẩm; người bán dành ra một phần năng lực mà lẽ ra có thể bán cho nơi khác.

- **Sản lượng:** một số lượng trở thành sản lượng hằng tháng hoặc định kỳ trong biên độ đã thống nhất.
- **Chất lượng:** một lần kiểm định trở thành cơ sở thống nhất áp dụng cho mọi lô.
- **Giá:** một mức giá trở thành cơ chế xác định hoặc xem xét lại giá theo thời gian.
- **Quan hệ:** một giao dịch trở thành chuỗi đánh giá, điều chỉnh và gia hạn.

## Mười hai điểm cần thống nhất

1. **Quy cách sản phẩm.** Ghi quy cách thành văn bản, gồm các chỉ tiêu, giới hạn và phương pháp kiểm nghiệm quan trọng với mục đích sử dụng, và đánh số phiên bản. Lưu mẫu đối chứng. Khi quy cách thay đổi, sửa bằng văn bản cho các lô sau thay vì đàm phán lại từng lô.
2. **Cơ sở chất lượng và kiểm nghiệm.** Thống nhất nơi lấy mẫu, ai lấy, phòng thí nghiệm nào phân tích và kết quả nào được ưu tiên. Với một chương trình, cần thống nhất thêm tần suất kiểm nghiệm và bên chịu chi phí.
3. **Sản lượng định kỳ.** Thống nhất sản lượng hằng tháng hoặc định kỳ, biên độ được phép thay đổi và cách xác nhận, đặt hàng từng đợt. Sản lượng chưa có quy trình xác nhận và đặt hàng từng đợt mới chỉ là ý định, chưa phải kế hoạch.
4. **Lịch giao hàng.** Thống nhất khung thời gian giao hàng và thời điểm xác nhận trước. Nguồn cung nông sản đi theo mùa vụ: với sản phẩm phơi nắng như sắn lát khô chưa bóc vỏ, thời tiết ảnh hưởng đến tốc độ chuẩn bị sản lượng.
5. **Mức linh hoạt của nguồn cung.** Thống nhất mỗi bên cần báo trước bao lâu để thay đổi sản lượng hoặc lịch giao, và điều gì xảy ra khi một nguồn thiếu hàng. Nếu sử dụng nguồn xuất xứ thay thế, nguồn đó phải đáp ứng quy cách đã thống nhất và các yêu cầu áp dụng về xuất xứ, chứng từ, nhập khẩu và sản phẩm; chỉ có sự đồng ý của người mua là chưa đủ. Các sự kiện ngoài khả năng kiểm soát của hai bên cần một điều khoản mà cả hai đã thực sự đọc kỹ.
6. **Cơ chế giá.** Quyết định cách xác định giá trong thời hạn hợp đồng: cố định theo từng lô, cố định cho một giai đoạn, hoặc xem xét lại theo một tham chiếu đã thống nhất vào những thời điểm đã thống nhất. Mỗi cách chia sẻ rủi ro thị trường giữa người mua và người bán theo một kiểu khác nhau. Cơ chế quan trọng không kém con số ban đầu, vì nó quyết định điều gì xảy ra khi thị trường biến động.
7. **Thanh toán.** Thống nhất phương thức và thời hạn thanh toán cho chương trình, và việc chúng có thể thay đổi khi quan hệ phát triển hay không. Trả tiền trước, L/C, nhờ thu kèm chứng từ, ghi sổ và ký gửi phân bổ rủi ro giữa nhà xuất khẩu và nhà nhập khẩu theo những cách khác nhau, và không phương thức nào thay thế được cơ sở chất lượng và kiểm định đã thống nhất.
8. **Trách nhiệm giao hàng.** Ghi rõ điều kiện Incoterms, phiên bản và địa điểm chỉ định cho từng lô hoặc từng tuyến. Incoterms phân chia chi phí, rủi ro và nghĩa vụ, nhưng không quy định giá, thanh toán, chuyển quyền sở hữu hay biện pháp xử lý hàng không phù hợp, nên hợp đồng phải quy định các nội dung này. Xem thêm [FOB và CIF khác nhau thế nào](${FOB_CIF.vi}).
9. **Chứng từ.** Xác định những chứng từ cần thiết, bên chịu trách nhiệm cung cấp và thời hạn hoàn thành. Ghi nhận rõ các điều kiện thương mại đã thống nhất và những thay đổi sau đó. Kiểm tra yêu cầu pháp lý về giao kết hợp đồng theo từng giao dịch với đơn vị tư vấn phù hợp.
10. **Kiểm định và nghiệm thu.** Thống nhất hàng được kiểm định ở đâu, khi nào, và thời điểm nào một lô được coi là đã nghiệm thu. Nếu không, cùng một lô có thể được chấp nhận khi đóng hàng nhưng bị từ chối tại nơi đến.
11. **Lô hàng không phù hợp.** Thống nhất thời hạn thông báo khiếu nại về chất lượng hoặc số lượng, cách dùng mẫu lưu và kiểm nghiệm lại độc lập, và thứ tự biện pháp xử lý: điều chỉnh giá, thay thế hoặc từ chối. Thống nhất cách giải quyết tranh chấp. Trong một số ngành hàng nông sản, các bên dùng mẫu hợp đồng chuẩn và trọng tài của hiệp hội ngành; ví dụ Gafta công bố các mẫu hợp đồng chuẩn cho thương mại ngũ cốc và thức ăn chăn nuôi. Mẫu đó có phù hợp với giao dịch của doanh nghiệp hay không do các bên và tư vấn của họ quyết định.
12. **Đánh giá và gia hạn.** Đặt các mốc đánh giá, ví dụ mỗi quý, để so sánh chất lượng, tiến độ và sản lượng với thỏa thuận, và thống nhất cách gia hạn, sửa đổi hoặc chấm dứt chương trình.

## Vì sao một mức giá phù hợp là chưa đủ

Một mức giá ban đầu phù hợp chưa đủ để bảo đảm chương trình cung ứng dài hạn thành công. Chương trình còn phụ thuộc vào quy cách và chất lượng nhất quán, lịch giao ổn định, quy trình khiếu nại đã thống nhất và tính liên tục của nguồn cung.

Những biến động về nguồn cung nông sản và nhu cầu nhập khẩu có thể ảnh hưởng đến khả năng cung ứng nguyên liệu. Khi phát triển chương trình thu mua định kỳ, doanh nghiệp nên trao đổi về tính liên tục của nguồn cung, mức linh hoạt cho phép và cơ chế đánh giá điều kiện thương mại. [Bài phân tích thị trường sắn lát theo kỳ của HMV](${MARKET.vi}) là một ví dụ về sự thay đổi cơ cấu nguồn cung.

## Bảng kiểm tra khi trao đổi cung ứng nông sản dài hạn

Dùng các câu hỏi sau để chuẩn bị cho buổi trao đổi thương mại đầu tiên. Đây là tài liệu tham khảo chung, không phải mẫu hợp đồng.

- Chúng ta đã ghi quy cách thành văn bản, có phiên bản, phương pháp kiểm nghiệm và mẫu đối chứng chưa?
- Đã thống nhất nơi lấy mẫu, phòng thí nghiệm, phương pháp và kết quả nào được ưu tiên chưa?
- Cần sản lượng hằng tháng hoặc định kỳ bao nhiêu, trong biên độ nào, xác nhận và đặt hàng từng đợt ra sao?
- Cần những khung giao hàng nào, xác nhận trước bao lâu?
- Mỗi bên cần báo trước bao lâu để thay đổi sản lượng hoặc lịch giao? Khi một nguồn thiếu hàng thì sao?
- Giá được xác định hoặc xem xét lại thế nào trong thời hạn hợp đồng?
- Phương thức và thời hạn thanh toán nào, có thay đổi khi quan hệ phát triển không?
- Incoterms nào, phiên bản và địa điểm chỉ định nào cho từng tuyến?
- Mỗi thị trường đích cần chứng từ gì, ai cung cấp, khi nào? Các điều kiện đã thống nhất đã được ghi nhận rõ chưa?
- Mỗi lô được kiểm định và nghiệm thu ở đâu, khi nào?
- Quy trình khiếu nại là gì, tranh chấp được giải quyết thế nào?
- Khi nào đánh giá việc thực hiện, hợp đồng được gia hạn hoặc chấm dứt ra sao?

## HMV Global có thể hỗ trợ ở đâu

HMV Global hỗ trợ người mua phát triển nguồn cung nông sản định kỳ từ Việt Nam, như [sắn lát khô](${CASSAVA.vi}) cho sản xuất công nghiệp và [chanh dây](${PASSION.vi}) cho F&B và phân phối. Trong phạm vi được thống nhất cho từng yêu cầu, HMV làm rõ yêu cầu, đánh giá nguồn cung theo yêu cầu đó, đàm phán điều kiện thương mại, điều phối thỏa thuận và hỗ trợ thực hiện. Nguồn hàng và sản lượng phụ thuộc mùa vụ và nguồn cung, được xác nhận trong từng đề xuất; vai trò và cam kết của HMV được xác định trong từng đề xuất và thỏa thuận.

Đội ngũ HMV đàm phán trực tiếp bằng tiếng Trung, giúp xác nhận chính xác quy cách, lịch giao và điều kiện. Xem [cách HMV tổ chức một giao dịch](${TRADE.vi}), hoặc đọc trước [cách so sánh báo giá nhà cung cấp](${QUOTATIONS.vi}).

## Nguồn tham khảo

- [Phòng Thương mại Quốc tế (ICC): Incoterms® 2020](${ICC})
- [Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Know Your Incoterms](${ITA_INCOTERMS})
- [Cục Quản lý Thương mại Quốc tế Hoa Kỳ: Methods of Payment](${ITA_PAYMENT})
- [Gafta: các mẫu hợp đồng chuẩn](${GAFTA})

Bài viết mang tính giáo dục thương mại chung, không phải tư vấn pháp lý hay mẫu hợp đồng cho một giao dịch cụ thể.
`;

const DATE = { vi: 'Tháng 12, 2026', en: 'December 2026' };
const CATEGORY = { vi: 'Kiến thức thương mại', en: 'Commercial Intelligence' };
// What both guides share: the Commercial Intelligence pillar and date, the agricultural lane of the Contact page, and an
// AI-generated editorial illustration (`artwork`: the key of its image in features/articles/bundled.js IMAGES, and its
// description in both languages).
const GUIDE = { date: DATE, category: CATEGORY, pillar: 'commercial', lane: 'agriculture', illustration: true };
const artwork = (image, vi, en) => ({ image, alt: { vi, en } });
// `modified` (optional, an ISO date; the article's structured data `dateModified`): the date of a real revision after publication.
// The quotation guide was published (PR #49) and revised (PR #50) on 2026-12-03, so the two dates are the same; a guide that
// was not revised has none.

export const commercialIntelligenceArticles = [
  {
    ...GUIDE, id: 'supplier-quotation-guide', slug: { vi: 'so-sanh-bao-gia-nha-cung-cap-nong-san', en: 'comparing-agricultural-supplier-quotations' }, iso: '2026-12-03', modified: '2026-12-03',
    ...artwork('blog-supplier-quotation', 'Ảnh minh họa so sánh báo giá của hai nhà cung cấp với logo HMV Global.', 'Editorial illustration titled So sánh báo giá, with the HMV Global logo and two supplier quotations being compared.'),
    title: { vi: 'So sánh báo giá nhà cung cấp nông sản: 10 điều cần kiểm tra', en: 'How to Compare Agricultural Supplier Quotations: 10 Points to Check' },
    description: { vi: 'So sánh báo giá nhà cung cấp nông sản qua 10 điểm, từ quy cách, chất lượng, Incoterms đến thanh toán, chứng từ và khả năng cung ứng liên tục.', en: 'Compare agricultural supplier quotations on 10 points, from specification, quality and Incoterms to payment, documents and supply continuity.' },
    cta: { vi: 'Bạn đang chuẩn bị đàm phán nguồn cung nông sản? Trao đổi với đội ngũ HMV về quy cách sản phẩm, sản lượng, điều kiện thương mại và phương án cung ứng.', en: "Planning an agricultural sourcing negotiation? Discuss product specifications, volumes, commercial terms and supply arrangements with HMV's team." },
    ctaButton: { vi: 'Trao đổi nhu cầu thu mua', en: 'Discuss Your Sourcing Requirements' },
    body: { vi: quotationsVi, en: quotationsEn },
  },
  {
    ...GUIDE, id: 'supply-agreement-guide', slug: { vi: 'dam-phan-hop-dong-cung-ung-nong-san-dai-han', en: 'negotiating-long-term-agricultural-supply-agreements' }, iso: '2026-12-03',
    ...artwork('blog-supply-agreement', 'Ảnh minh họa hợp đồng và kế hoạch cung ứng nông sản dài hạn với logo HMV Global.', 'Editorial illustration titled Cung ứng dài hạn, with the HMV Global logo, a supply agreement and recurring agricultural supply planning.'),
    title: { vi: 'Những điều doanh nghiệp cần thống nhất khi đàm phán hợp đồng cung ứng nông sản dài hạn', en: 'How to Negotiate a Long-Term Agricultural Supply Agreement' },
    description: { vi: 'Những điều cần thống nhất trong hợp đồng cung ứng nông sản dài hạn: quy cách, sản lượng, lịch giao, cơ chế giá, thanh toán, chất lượng và khiếu nại.', en: 'What to agree in a long-term agricultural supply agreement: specification, volumes, schedule, pricing mechanism, payment, quality and claims.' },
    cta: { vi: 'Bạn đang lên kế hoạch cung ứng nông sản định kỳ? Hãy cùng trao đổi cách chương trình sẽ vận hành.', en: "Planning a recurring supply of an agricultural raw material? Let's discuss how the programme would work." },
    ctaButton: { vi: 'Trao đổi chương trình cung ứng', en: 'Discuss a Supply Programme' },
    body: { vi: agreementsVi, en: agreementsEn },
  },
];
