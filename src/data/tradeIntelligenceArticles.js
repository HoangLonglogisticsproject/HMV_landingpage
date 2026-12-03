// Trade & Logistics Intelligence (sprint 01): three general educational guides, EN and VI, appended to the HMV Insights
// collection (data/articles.js). They describe how port release, container charges and delivery terms work in general; they
// say nothing about HMV's own operations, cargo, partners or prices. Every figure in the two worked examples is hypothetical.
// External references are public sources of the rules, never a citation of an HMV shipment. Editorial copy awaiting owner
// approval: no expert review is claimed, so the author is the organization (views/meta.js `articleJsonLd`).
// Block shapes: bundled.js `toDoc`; inline links `[text](path)` are written per language.
const RELEASE = { en: '/blog/cargo-arrived-at-port-not-released', vi: '/vi/tin-tuc/hang-ve-cang-chua-lay-duoc' };
const CHARGES = { en: '/blog/demurrage-detention-storage-charges', vi: '/vi/tin-tuc/phi-dem-det-storage' };
const FOB_CIF = { en: '/blog/fob-vs-cif-buyer-guide', vi: '/vi/tin-tuc/fob-va-cif-khac-nhau-the-nao' };
const CASSAVA = { en: '/products/dried-cassava-chips', vi: '/vi/san-pham/san-lat-kho' };
const PASSION = { en: '/products/passion-fruit', vi: '/vi/san-pham/chanh-day' };

const VNTR = { en: 'https://vntr.moit.gov.vn/procedures/detail/3', vi: 'https://vntr.moit.gov.vn/vi/procedures/detail/3' };
const MAERSK_VN = 'https://www.maersk.com/local-information/asia-pacific/vietnam/import';
const MAERSK_GT = 'https://www.maersk.com/it-it/local-information/latin-america/guatemala/import';
const ICC_OVERVIEW = 'https://iccwbo.org/business-solutions/incoterms-rules/incoterms-2020/';
const ICC_QA = 'https://library.iccwbo.org/clp/clp-incoterms-qa-2020.htm?AGENT=ICC_HQ';
const ICC_RULES = 'https://library.iccwbo.org/clp/clp-incoterms.htm?AGENT=ICC_FIN';

// Vietnamese bodies are written with these helpers (the same blocks as the English ones' tuples: bundled.js `toDoc`).
const para = text => ['p', text];
const heading = text => ['h2', text];
const bullets = items => ['ul', items];
const steps = items => ['ol', items];

const releaseVi = [
  para('Hàng đã cập cảng không đồng nghĩa với việc doanh nghiệp có thể điều xe đến lấy ngay. Việc nhận hàng phụ thuộc nhiều điều kiện: tình trạng dỡ hàng, chứng từ, thủ tục hải quan, lệnh giao hàng và yêu cầu tại cảng. Nếu chỉ theo dõi ngày tàu đến mà không theo dõi các điều kiện nhận hàng, doanh nghiệp dễ phát sinh phí và bỏ lỡ kế hoạch nhập kho.'),
  heading('Phân biệt ba trạng thái của lô hàng'),
  bullets([
    ['Hàng đã đến:', 'tàu đã đến điểm đích theo thông tin vận tải. Container có thể vẫn đang chờ dỡ hoặc cập nhật tình trạng giao nhận.'],
    ['Đã thông quan:', 'thủ tục hải quan của lô hàng đã đạt trạng thái tương ứng với quy định áp dụng. Điều này không mặc nhiên có nghĩa mọi điều kiện giao nhận của hãng tàu và cảng đã hoàn tất.'],
    ['Đủ điều kiện nhận hàng:', 'các yêu cầu của những bên liên quan đã được đáp ứng để hàng có thể bàn giao hợp pháp. Doanh nghiệp cần xác nhận trạng thái cụ thể trước khi điều xe.'],
  ]),
  heading('Checklist để xác định điểm nghẽn'),
  steps([
    'Xác nhận trạng thái hàng với hãng vận tải hoặc đại lý: hàng đã sẵn sàng giao hay chưa, các điều kiện giao nhận còn thiếu là gì.',
    'Đối chiếu bộ chứng từ với thông tin thực tế của lô hàng. Nếu có sai lệch, liên hệ bên có trách nhiệm để chỉnh sửa hoặc bổ sung theo quy định.',
    'Kiểm tra tình trạng hồ sơ hải quan, nghĩa vụ thuế và yêu cầu kiểm tra chuyên ngành nếu có. Không tự suy đoán rằng mọi lô hàng đều có cùng điều kiện.',
    'Xác nhận các yêu cầu về lệnh giao hàng, phí phải thanh toán và điều kiện tại điểm nhận. Chỉ thực hiện việc lấy hàng khi có đầy đủ xác nhận cần thiết.',
    'Thống nhất thời gian nhận hàng với bộ phận vận tải và kho. Theo dõi thời gian miễn phí và các chi phí có thể phát sinh trong khi chờ.',
  ]),
  heading('Ai chịu trách nhiệm ở từng giai đoạn?'),
  para('Hãng vận tải hoặc đại lý xác nhận các điều kiện bàn giao theo hợp đồng vận tải. Cơ quan hải quan và các cơ quan chuyên ngành có thẩm quyền quyết định việc xử lý theo quy định. Cảng hoặc kho thực hiện giao nhận theo điều kiện áp dụng tại địa điểm. Bộ phận xuất nhập khẩu của doanh nghiệp cần tổng hợp thông tin, phân công trách nhiệm và xác nhận các mốc với những bên liên quan.'),
  para('Một đầu mối điều phối giúp các bên cùng nhìn thấy tình trạng của lô hàng. Điều này không thay thế thẩm quyền kiểm tra, cấp phép hoặc quyết định thông quan của cơ quan quản lý.'),
  heading('Quản lý chi phí và kế hoạch thu mua'),
  para(`Khi thời gian giao nhận thay đổi, hãy cập nhật kế hoạch kho, nhu cầu sản xuất và các chi phí dự kiến. Phí lưu container, lưu bãi và phí chờ cần được đọc theo báo giá hoặc điều khoản thực tế. Xem thêm [phân biệt DEM, DET và Storage](${CHARGES.vi}).`),
  para(`Đối với các doanh nghiệp mua nông sản định kỳ, việc thống nhất trách nhiệm giao hàng và điểm bàn giao từ lúc đàm phán hợp đồng cũng giúp giảm bất đồng về chi phí. Tham khảo [FOB và CIF trong thương mại B2B](${FOB_CIF.vi}).`),
  heading('Trao đổi với HMV Global'),
  para('HMV Global kết hợp chuyên môn hải quan, điều phối logistics và kinh nghiệm thương mại. Doanh nghiệp có thể gửi yêu cầu tổng quan về lô hàng để đội ngũ thương mại đánh giá phạm vi hỗ trợ phù hợp. Phương án, thời gian và chi phí được xác nhận riêng theo yêu cầu thực tế và quy định áp dụng. Không có cam kết bỏ qua kiểm tra hoặc bảo đảm thông quan.'),
  heading('Nguồn tham khảo'),
  para(`Quy định hải quan: [Vietnam National Trade Repository (VNTR), Bộ Công Thương — thủ tục và hồ sơ hải quan đối với hàng hóa nhập khẩu](${VNTR.vi}). Điều kiện của một hãng tàu: [Maersk — thông tin nhập khẩu tại Việt Nam](${MAERSK_VN}) nêu điều kiện phát lệnh giao hàng điện tử, thanh toán và free time của riêng Maersk; đó không phải quy định pháp luật Việt Nam và không áp dụng cho hãng tàu khác. Điều kiện nhận hàng tại cảng hoặc kho do từng địa điểm quy định. Nội dung mang tính hướng dẫn tổng quan; các điều kiện cụ thể phụ thuộc lô hàng, hợp đồng và quy định hiện hành.`),
];
const releaseEn = [
  ['p', "A vessel's arrival does not mean its cargo is ready for collection. Importers may still need confirmation of cargo availability, transport documentation, customs status, carrier release and terminal requirements. Dispatching a truck based on an arrival date alone can disrupt warehouse planning and create avoidable charges."],
  ['h2', 'Three distinct shipment milestones'],
  ['ul', [
    ['Arrived:', 'the vessel has reached its destination according to the transport update. Discharge and availability may still be pending.'],
    ['Customs cleared:', 'the relevant customs process has reached the applicable release status. Carrier and terminal conditions may still be outstanding.'],
    ['Available for lawful collection:', 'the relevant handover conditions have been satisfied. Confirm the specific release status before dispatching inland transport.'],
  ]],
  ['h2', 'A practical readiness checklist'],
  ['ol', [
    'Confirm cargo availability and outstanding release conditions with the carrier or its agent.',
    'Reconcile the relevant shipment documents with the actual consignment. Ask the responsible party to correct or supplement discrepancies through the applicable procedure.',
    'Establish the status of customs formalities, payment obligations and any required specialized inspection. Requirements vary by consignment.',
    'Confirm delivery-order conditions, outstanding charges and applicable collection requirements. Collect only after the required confirmations have been obtained.',
    'Coordinate the collection window with inland transport and the receiving warehouse. Monitor agreed free time and possible additional charges while awaiting release.',
  ]],
  ['h2', 'Clarify responsibilities before arranging collection'],
  ['p', 'The carrier or its agent confirms its handover conditions under the transport contract. Customs and other competent authorities determine regulatory treatment under applicable law. A terminal or warehouse implements its own release arrangements. The importer should bring those statuses together, assign responsibilities and coordinate the handover with all relevant parties.'],
  ['p', 'A single coordinating contact can improve information flow, but cannot replace statutory inspections, licensing or release decisions by competent authorities.'],
  ['h2', 'Protect the procurement plan as well as the freight budget'],
  ['p', `When release timing changes, revisit warehouse capacity, production requirements and the cost forecast. Read container and storage charges against the actual quotation and applicable tariff. See the guide to [demurrage, detention and storage](${CHARGES.en}).`],
  ['p', `For recurring agricultural procurement, agreeing delivery responsibilities before contracting also helps prevent cost disputes. Read [FOB versus CIF for B2B buyers](${FOB_CIF.en}).`],
  ['h2', 'Discuss your requirements with HMV Global'],
  ['p', 'HMV Global combines customs knowledge, logistics coordination and commercial experience. Businesses can submit a general shipment inquiry for an assessment of the appropriate support. Scope, timing and costs are confirmed against the individual requirements and applicable regulations. HMV does not promise exemption from checks or guaranteed customs clearance.'],
  ['h2', 'References'],
  ['p', `Customs requirements: [Vietnam National Trade Repository (VNTR), Ministry of Industry and Trade — customs documents for imported goods](${VNTR.en}). One carrier's conditions: [Maersk — Vietnam imports](${MAERSK_VN}) sets out Maersk's own electronic delivery order, payment and free-time conditions; they are not Vietnamese law and do not apply to other carriers. Collection arrangements at a port terminal or warehouse are set by that location. This is general educational guidance, not a determination of the requirements for a particular shipment.`],
];

const chargesVi = [
  para('Cước vận chuyển quốc tế không phải khoản chi duy nhất khi nhập hàng bằng container. Nếu việc lấy hàng hoặc trả vỏ không diễn ra trong khoảng thời gian đã thỏa thuận, doanh nghiệp có thể phát sinh DEM, DET hoặc Storage. Hiểu cách tính từng khoản giúp bộ phận mua hàng dự trù ngân sách và so sánh báo giá chính xác hơn.'),
  heading('DEM, DET và Storage khác nhau thế nào?'),
  bullets([
    ['DEM — Demurrage:', 'thường là khoản phí liên quan đến container của hãng vận tải còn nằm trong cảng hoặc terminal quá thời gian miễn phí áp dụng.'],
    ['DET — Detention:', 'thường liên quan đến việc giữ container của hãng vận tải bên ngoài cảng hoặc terminal quá thời gian đã thỏa thuận.'],
    ['Storage — Phí lưu bãi:', 'liên quan đến việc chiếm dụng không gian lưu giữ tại cảng, terminal hoặc kho. Khoản phí này có thể được thu riêng hoặc được gộp trong biểu phí khác, tùy điều khoản.'],
  ]),
  para('Không áp dụng một mốc tính phí chung cho mọi hãng tàu, mọi cảng và mọi loại container. Một số biểu phí kết hợp DEM và DET; một số áp dụng riêng. Khoản lưu bãi có thể đã bao gồm trong giá tính phí của hãng vận tải.'),
  heading('Free time cần được đọc thế nào?'),
  para('Free time là khoảng thời gian được miễn một khoản phí nhất định theo thỏa thuận. Cần kiểm tra ngày bắt đầu, cách đếm ngày, ngày cuối miễn phí, loại container, đơn vị tính tiền, mức phí theo từng bậc và khoản nào đã bao gồm trong báo giá.'),
  para('Không mặc định rằng ngày cuối tuần luôn được miễn phí hoặc rằng DEM, DET và Storage sử dụng cùng một số ngày miễn phí.'),
  heading('Ví dụ chi phí hoàn toàn giả định'),
  para('Giả sử một container có 5 ngày DEM miễn phí, thực tế sử dụng 7 ngày, mức phí giả định 40 USD/ngày cho hai ngày vượt. Khoản DEM là 2 × 40 = 80 USD. Nếu biểu phí DET riêng có 3 ngày miễn phí, container được giữ ngoài cảng 4 ngày và phí vượt là 30 USD/ngày, DET là 1 × 30 = 30 USD.'),
  para('Tổng hai khoản trong ví dụ là 110 USD. Nếu phí Storage riêng được áp dụng, cần cộng theo điều khoản thực tế; nếu Storage đã nằm trong DEM thì không cộng trùng. Ví dụ chỉ minh họa phép tính đơn giản. Đây không phải báo giá HMV, biểu phí của hãng tàu hoặc mức phí thực tế. Biểu phí theo bậc, thời điểm và loại container có thể khiến kết quả khác đáng kể.'),
  heading('Năm câu hỏi trước khi duyệt báo giá'),
  bullets([
    'Free time được áp dụng cho khoản phí nào và từ thời điểm nào?',
    'Phí được tính riêng hay kết hợp? Storage đã bao gồm chưa?',
    'Ai có trách nhiệm theo dõi các mốc nhận hàng và trả container?',
    'Nếu lịch nhận hàng thay đổi, bộ phận nào xác nhận thông tin với nhà vận tải và kho?',
    'Báo giá nào còn thiếu chi phí tại điểm đến, thuế hoặc phí phát sinh có điều kiện?',
  ]),
  heading('Liên kết chi phí với đàm phán thương mại'),
  para(`Khi so sánh hai báo giá nông sản hoặc nguyên liệu công nghiệp, hãy đối chiếu cùng điểm đến và cùng phạm vi trách nhiệm. Một điều kiện giao hàng có cước ban đầu thấp chưa chắc tạo ra tổng chi phí thấp hơn. Đọc [hướng dẫn FOB và CIF](${FOB_CIF.vi}) để hiểu cách phân chia chi phí và rủi ro. Nếu hàng đã về nhưng chưa nhận được, xem [checklist điều kiện nhận hàng tại cảng](${RELEASE.vi}).`),
  heading('Nguồn tham khảo'),
  para(`[Maersk — Vietnam imports, Demurrage and Detention](${MAERSK_VN}): định nghĩa và free time do Maersk công bố cho hàng nhập khẩu vào Việt Nam, trong đó khoản demurrage của Maersk đã bao gồm chi phí lưu bãi tại terminal. [Maersk — Guatemala import](${MAERSK_GT}): ví dụ ở một thị trường khác, nơi lưu bãi, demurrage và detention được gộp trong một mức free time tiêu chuẩn; đây chỉ minh họa rằng cách tính phí khác nhau, không phải biểu phí tại Việt Nam. Hãy đối chiếu báo giá và biểu phí áp dụng cho lô hàng thực tế trước khi tính chi phí.`),
];
const chargesEn = [
  ['p', "Ocean freight is only one part of a containerized import's cost. If collection or container return falls outside the applicable free-time arrangement, demurrage, detention or storage may increase the final logistics cost. Understanding how each charge works makes quotation comparisons more meaningful."],
  ['h2', 'Distinguish the three charges'],
  ['ul', [
    ['Demurrage (DEM):', "generally concerns a carrier's container remaining inside a port or terminal beyond applicable free time."],
    ['Detention (DET):', "generally concerns the carrier's equipment being held outside the terminal beyond the agreed period."],
    ['Storage:', 'concerns the space occupied at a terminal, port or warehouse. Depending on the tariff, it may be billed separately or included in another charge.'],
  ]],
  ['p', "There is no universal schedule covering every carrier, terminal or container type. Some arrangements combine demurrage and detention; others separate them. Terminal storage can be included in a carrier's charging structure."],
  ['h2', 'Read free time against the actual terms'],
  ['p', 'Confirm the start date, how days are counted, the last free day, the equipment type, charging unit, rate tiers and included services. Do not assume weekends are excluded or that all charges use the same free-time clock.'],
  ['h2', 'A purely illustrative cost calculation'],
  ['p', 'Suppose one container has five free demurrage days, is held for seven days and incurs a hypothetical USD 40 per extra day. Demurrage is 2 × 40 = USD 80. Suppose detention is assessed separately, with three free days, four days outside the terminal and a hypothetical USD 30 per extra day. Detention is 1 × 30 = USD 30.'],
  ['p', 'The combined example is USD 110. Add separate storage only if it is applicable and not already included. These numbers demonstrate arithmetic, not an HMV quotation or an actual carrier tariff. Real tiered rates, date conventions and equipment categories can change the result substantially.'],
  ['h2', 'Five questions before accepting a freight quotation'],
  ['ul', [
    'Which charge does free time cover, and when does its clock start?',
    'Are charges combined or separate? Is terminal storage included?',
    'Who monitors collection and empty-container return milestones?',
    'If the collection schedule changes, who confirms the new plan with the carrier and warehouse?',
    'Which destination costs, taxes or conditional charges remain outside the quotation?',
  ]],
  ['h2', 'Connect logistics cost to the purchase negotiation'],
  ['p', `Compare agricultural or industrial procurement offers using the same destination and responsibility scope. A lower initial freight quote does not necessarily mean a lower total cost. See [FOB versus CIF for B2B buyers](${FOB_CIF.en}) for the difference between cost allocation and risk transfer. For an arrived consignment awaiting collection, refer to the [port collection readiness checklist](${RELEASE.en}).`],
  ['h2', 'References'],
  ['p', `[Maersk — Vietnam imports, Demurrage and Detention](${MAERSK_VN}): the definitions and free time Maersk publishes for imports into Vietnam, where its demurrage charge includes terminal storage costs. [Maersk — Guatemala import](${MAERSK_GT}): an example from another market where storage, demurrage and detention share one standard free time; it only illustrates that charging structures differ and is not a Vietnam tariff. Always use the applicable quotation and tariff for a real shipment.`],
];

const fobCifVi = [
  para('Khi mua nguyên liệu từ nhà cung cấp quốc tế, người mua thường nhận báo giá theo các điều kiện giao hàng khác nhau. So sánh riêng đơn giá FOB với đơn giá CIF dễ dẫn đến quyết định sai vì hai báo giá có thể bao gồm những khoản chi phí khác nhau. Điều quan trọng là quy về cùng phạm vi giao dịch và hiểu thời điểm chuyển giao rủi ro.'),
  heading('FOB và CIF theo Incoterms® 2020'),
  bullets([
    ['FOB — Free on Board:', 'người bán giao hàng lên tàu tại cảng xếp hàng được nêu trong hợp đồng. Rủi ro chuyển sang người mua khi hàng đã ở trên tàu. Theo điều kiện này, người mua thông thường thu xếp chặng vận tải chính.'],
    ['CIF — Cost, Insurance and Freight:', 'người bán thu xếp và thanh toán cước vận tải đến cảng đích được nêu, đồng thời thu xếp bảo hiểm theo yêu cầu của điều kiện CIF. Tuy nhiên, rủi ro cũng chuyển sang người mua khi hàng đã ở trên tàu tại cảng xếp, không phải khi hàng tới cảng đích.'],
  ]),
  para('Điểm cần nhớ: bên thanh toán cước vận chuyển không nhất thiết là bên chịu rủi ro suốt hành trình. CIF cũng không mặc nhiên bao gồm mọi khoản chi phí tại nơi đến.'),
  heading('Cần thống nhất cả điểm bàn giao và phạm vi chi phí'),
  para('FOB và CIF là hai điều kiện dành cho vận tải đường biển hoặc đường thủy nội địa. Với hàng giao cho người vận tải tại terminal trước khi xếp tàu, hoặc vận tải đa phương thức, nên xem xét các điều kiện phù hợp như FCA hoặc CIP tùy cách giao hàng, bảo hiểm và phân chia trách nhiệm. Không áp dụng FOB hay CIF một cách máy móc chỉ vì báo giá sử dụng các chữ viết tắt đó.'),
  para('Khi đàm phán, ghi cụ thể địa điểm hoặc cảng được nêu và phiên bản Incoterms. Điều khoản thanh toán, quyền sở hữu, quy cách chất lượng, chứng từ và xử lý vi phạm hợp đồng vẫn cần được thống nhất riêng.'),
  heading('Ví dụ so sánh hai báo giá giả định'),
  para('Giả sử có hai báo giá cho cùng một lô hàng, cùng chất lượng, số lượng và thời điểm giao. Báo giá FOB là 18.000 USD. Chi phí cước do người mua thu xếp giả định là 2.000 USD và bảo hiểm tương đương là 200 USD. Tổng tạm tính đến cùng phạm vi vận tải và bảo hiểm là 20.200 USD.'),
  para('Báo giá CIF giả định là 20.400 USD. Chênh lệch ở phạm vi đang so sánh là 200 USD, nhưng chưa thể kết luận phương án nào tốt hơn nếu chưa kiểm tra mức bảo hiểm, chi phí tại cảng đích, thuế, thời gian giao hàng và các trách nhiệm ngoài báo giá. Các con số này chỉ phục vụ minh họa, không phải giá nông sản hoặc giá dịch vụ HMV.'),
  heading('Checklist khi đàm phán hợp đồng nông sản B2B'),
  bullets([
    'Xác định đúng sản phẩm, quy cách, dung sai và phương pháp kiểm tra chất lượng.',
    'Thống nhất sản lượng, lịch giao và nơi giao nhận.',
    'Ghi rõ điều kiện Incoterms, địa điểm được nêu và trách nhiệm thu xếp vận tải.',
    'Kiểm tra phạm vi bảo hiểm, hồ sơ và các chi phí có điều kiện.',
    'Thống nhất phương thức thanh toán và cách xử lý trường hợp lô hàng không đáp ứng điều khoản hợp đồng.',
  ]),
  para('Cần so sánh trọn gói các đề xuất? Xem [vì sao nhà cung cấp có giá thấp nhất chưa chắc là lựa chọn tốt nhất](/vi/tin-tuc/so-sanh-bao-gia-nha-cung-cap-nong-san).'),
  para(`HMV Global tiếp nhận yêu cầu thu mua dựa trên sản phẩm, thị trường đích và sản lượng trước khi trao đổi đề xuất thương mại. Người mua có thể tìm hiểu [sắn lát khô](${CASSAVA.vi}), [chanh dây](${PASSION.vi}) hoặc gửi yêu cầu thu mua qua [trang Liên hệ](/vi/contact). Thông số, nguồn cung, giá và điều kiện giao hàng được xác nhận theo từng giao dịch.`),
  para(`Xem thêm [phí DEM, DET và Storage](${CHARGES.vi}) để kiểm tra những chi phí giao nhận có thể nằm ngoài phạm vi báo giá.`),
  heading('Nguồn tham khảo'),
  para(`[ICC — Incoterms® 2020: tổng quan](${ICC_OVERVIEW}); [ICC — Incoterms 2020 Q&A](${ICC_QA}); [ICC — các quy tắc Incoterms](${ICC_RULES}). Bài viết giải thích tổng quan bằng lời của HMV, không thay thế bộ quy tắc chính thức hoặc hợp đồng mua bán của doanh nghiệp.`),
];
const fobCifEn = [
  ['p', 'International suppliers may quote the same type of goods under different delivery terms. Comparing a FOB unit price directly with a CIF price can be misleading because the quotations include different obligations and costs. A meaningful procurement comparison puts both offers on a consistent basis and distinguishes cost allocation from the transfer of risk.'],
  ['h2', 'FOB and CIF under Incoterms® 2020'],
  ['ul', [
    ['FOB — Free on Board:', 'the seller delivers the goods on board the vessel at the named shipment port. Risk transfers when the goods are on board. The buyer generally arranges the main carriage.'],
    ['CIF — Cost, Insurance and Freight:', 'the seller arranges and pays for freight to the named destination port and obtains the insurance required by the rule. Risk still transfers on board the vessel at the shipment port, not on arrival at the destination.'],
  ]],
  ['p', 'The party paying for carriage is not necessarily the party bearing transit risk. A CIF quote does not automatically cover every destination expense.'],
  ['h2', 'Agree the handover point and the quotation scope'],
  ['p', 'FOB and CIF are maritime rules. Where goods are handed to a carrier at a terminal before loading, or moved by multiple transport modes, consider whether FCA or CIP is more suitable to the intended delivery and insurance arrangement. Select the rule to match the real handover rather than applying a familiar abbreviation by default.'],
  ['p', 'Specify the named port or place and Incoterms edition. Payment terms, title to goods, quality specifications, documents and remedies remain matters for the sales contract.'],
  ['h2', 'An illustrative comparison, not a market quotation'],
  ['p', 'Suppose two offers cover the same lot, quality, quantity and delivery period. The hypothetical FOB price is USD 18,000; buyer-arranged freight is USD 2,000 and equivalent insurance is USD 200. The preliminary comparison total is USD 20,200.'],
  ['p', 'The hypothetical CIF offer is USD 20,400. The difference within that comparison scope is USD 200. It is not enough to determine the preferred offer: insurance coverage, destination expenses, duties, timing and excluded responsibilities still need review. These figures are made up solely to demonstrate the comparison, not to quote an HMV product or service.'],
  ['h2', 'A procurement checklist for agricultural buyers'],
  ['ul', [
    'Agree the commodity, grade, tolerances and verification method.',
    'Define volume, delivery schedule and handover location.',
    'Specify the Incoterms rule, named location and transport responsibilities.',
    'Review insurance scope, required documentation and conditional charges.',
    'Agree payment arrangements and contractual treatment of non-conforming lots.',
  ]],
  ['p', 'Comparing complete offers? Read [why the lowest supplier quotation is not always the best procurement decision](/blog/comparing-agricultural-supplier-quotations).'],
  ['p', `HMV Global starts with the buyer's product, destination and volume requirements before discussing a supply proposal. Explore [dried cassava chips](${CASSAVA.en}), [passion fruit](${PASSION.en}), or send a sourcing inquiry through the [HMV Contact page](/contact). Specifications, availability, price and delivery commitments are confirmed for the individual transaction.`],
  ['p', `For possible charges outside the initial quotation, read the guide to [demurrage, detention and storage](${CHARGES.en}).`],
  ['h2', 'References'],
  ['p', `[ICC — Incoterms® 2020 overview](${ICC_OVERVIEW}); [ICC — Incoterms 2020 Q&A](${ICC_QA}); [ICC — Incoterms rules](${ICC_RULES}). This educational summary, in HMV's own words, is not a substitute for the official rules or the parties' sales contract.`],
];

const DATE = { vi: 'Tháng 12, 2026', en: 'December 2026' };
const LOGISTICS_BUTTON = { vi: 'Gửi yêu cầu đánh giá vận chuyển', en: 'Request Shipment Assessment' };
const LOGISTICS_CATEGORY = { vi: 'Kiến thức Logistics', en: 'Logistics Intelligence' };
const LOGISTICS_ALT = {
  vi: 'Ảnh minh họa biên tập "Kiến thức Logistics" với logo HMV Global, xe container, cảng và tàu container',
  en: 'Editorial illustration titled "Kiến thức Logistics" (Logistics knowledge) with the HMV Global logo, a container truck, a port and a container ship',
};

// `lane` makes the closing call to action a lane of the Contact page: 'logistics' (the general logistics inquiry) or
// 'agriculture' (Agricultural Sourcing, the default lane); see views/article/ArticleView.jsx. The covers are the owner's
// AI-generated editorial illustrations (`illustration`, features/articles/bundled.js): shown whole with a caption saying so,
// never as evidence of HMV's vehicles, vessels, facilities or people. The logistics one serves the two logistics guides,
// the FOB/CIF one only that guide.
export const tradeIntelligenceArticles = [
  {
    id: 'port-release-guide', slug: { vi: 'hang-ve-cang-chua-lay-duoc', en: 'cargo-arrived-at-port-not-released' }, iso: '2026-12-02',
    date: DATE, category: LOGISTICS_CATEGORY, pillar: 'logistics', image: 'blog-logistics', illustration: true, alt: LOGISTICS_ALT,
    title: { vi: 'Hàng về cảng nhưng chưa lấy được: Doanh nghiệp cần kiểm tra những gì?', en: 'Cargo Arrived at Port but Cannot Be Collected: What Should Importers Check?' },
    description: { vi: 'Phân biệt hàng cập cảng, thông quan và đủ điều kiện nhận hàng. Checklist giúp doanh nghiệp xác định vướng mắc trước khi điều xe.', en: 'Understand the difference between vessel arrival, customs clearance and cargo release. A practical checklist for importers planning port collection.' },
    cta: { vi: 'Trao đổi yêu cầu giao nhận của doanh nghiệp với HMV.', en: 'Discuss your shipment requirements with HMV.' },
    lane: 'logistics', ctaButton: LOGISTICS_BUTTON,
    body: { vi: releaseVi, en: releaseEn },
  },
  {
    id: 'dem-det-storage-guide', slug: { vi: 'phi-dem-det-storage', en: 'demurrage-detention-storage-charges' }, iso: '2026-12-02',
    date: DATE, category: LOGISTICS_CATEGORY, pillar: 'logistics', image: 'blog-logistics', illustration: true, alt: LOGISTICS_ALT,
    title: { vi: 'Phí DEM, DET và Storage là gì? Phân biệt và dự trù chi phí container', en: 'Demurrage, Detention and Storage Charges: What Is the Difference?' },
    description: { vi: 'Phân biệt phí lưu container tại cảng, ngoài cảng và phí lưu bãi; ví dụ tính chi phí giả định và checklist kiểm tra free time.', en: 'Compare container demurrage, detention and terminal storage, with a hypothetical cost example and a checklist for reviewing free time.' },
    cta: { vi: 'Trao đổi về chi phí và kế hoạch giao nhận với HMV.', en: 'Plan shipment costs and handovers with HMV.' },
    lane: 'logistics', ctaButton: LOGISTICS_BUTTON,
    body: { vi: chargesVi, en: chargesEn },
  },
  {
    id: 'fob-cif-buyer-guide', slug: { vi: 'fob-va-cif-khac-nhau-the-nao', en: 'fob-vs-cif-buyer-guide' }, iso: '2026-12-02',
    date: DATE, category: { vi: 'Kiến thức thương mại', en: 'Commercial Intelligence' }, pillar: 'commercial',
    image: 'blog-fob-cif', illustration: true,
    alt: {
      vi: 'Ảnh minh họa biên tập "Kiến thức thương mại" với logo HMV Global, thẻ FOB và CIF, báo giá và hợp đồng',
      en: 'Editorial illustration titled "Kiến thức thương mại" (Trade knowledge) with the HMV Global logo, FOB and CIF cards, a quotation and a contract',
    },
    title: { vi: 'FOB và CIF khác nhau thế nào? Cách so sánh báo giá trong thương mại B2B', en: 'FOB vs CIF in B2B Trade: Comparing Costs, Risk and Procurement Offers' },
    description: { vi: 'Phân biệt FOB và CIF theo Incoterms 2020, trách nhiệm cước và bảo hiểm, thời điểm chuyển giao rủi ro và cách so sánh báo giá B2B.', en: 'Learn how FOB and CIF allocate freight, insurance and risk under Incoterms 2020. Compare offers on a consistent basis before negotiating.' },
    cta: { vi: 'Thống nhất nhu cầu thu mua nông sản trước khi đàm phán điều kiện giao hàng.', en: 'Define your agricultural sourcing requirements before negotiating delivery terms.' },
    lane: 'agriculture', ctaButton: { vi: 'Trao đổi nhu cầu thu mua', en: 'Discuss Your Sourcing Requirements' },
    body: { vi: fobCifVi, en: fobCifEn },
  },
];
