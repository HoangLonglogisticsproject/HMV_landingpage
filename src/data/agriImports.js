import { brandName } from '@/data/ecosystem/architecture.js';
import { resolve } from './localized.js';

// What HMV AgriTrade is preparing to bring into Vietnam, by market of origin. Direction, origin, product, application and role are
// kept apart: a market is an entry of MARKETS (its page is /ecosystem/agri-trade/imports/<id>), a product an entry of PRODUCTS, an
// application an entry of USES with what is agreed for it. The menu, the page, the search and the intake
// (features/agri-imports/contract.js) read these lists; a new entry needs no new component. No stock, price, minimum
// order, duty or certificate is stated: none is confirmed. A product's `words`: what else it is called, for the search.
// Photographs: data/agriImportPhotos.js.
//
// Where the wording depends on whether requests can be sent, both are here: `open` (HMV takes them, or a review copy simulates it) and
// `closed` (the page is published for its specifications only).

const BRAND = brandName('agri-trade');

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);
const point = (title, text) => ({ title, text });

const USES = {
  CORN_FOOD: {
    name: t('Food-grade corn', 'Ngô thực phẩm'),
    app: t('Food milling and processing', 'Xay bột và chế biến thực phẩm'),
    spec: [
      point(t('Kernel characteristics', 'Đặc tính hạt'), t('Kernel colour, hardness and uniformity for the intended milling process.', 'Màu sắc, độ cứng và độ đồng đều theo yêu cầu xay xát.')),
      point(t('Milling specifications', 'Quy cách xay'), t('Moisture, broken kernels and foreign material against mill specifications.', 'Độ ẩm, tỷ lệ hạt vỡ và tạp chất theo quy cách của nhà máy.')),
      point(t('Testing', 'Kiểm nghiệm'), t('Test parameters and sample requirements for food processing trials.', 'Chỉ tiêu kiểm nghiệm và yêu cầu mẫu để đánh giá khả năng chế biến thực phẩm.')),
    ],
  },
  CORN_FEED: {
    name: t('Yellow feed corn', 'Ngô hạt vàng làm thức ăn chăn nuôi'),
    app: t('Feed manufacturing', 'Sản xuất thức ăn chăn nuôi'),
    spec: [
      point(t('Grade and test weight', 'Cấp hạng và dung trọng'), t('U.S. grade of yellow corn, test weight and the units used in the report.', 'Cấp hạng ngô vàng theo tiêu chuẩn Mỹ, dung trọng và đơn vị đo ghi trong hồ sơ.')),
      point(t('Grain quality', 'Chất lượng hạt'), t('Moisture, broken corn and foreign material (BCFM).', 'Độ ẩm, tỷ lệ hạt vỡ và tạp chất (BCFM).')),
      point(t('Mycotoxins', 'Độc tố nấm mốc'), t('Mill-specific limits, sampling method and lot-specific test results.', 'Giới hạn theo yêu cầu của nhà máy, phương pháp lấy mẫu và kết quả kiểm nghiệm theo lô.')),
    ],
  },
  SOY_FOOD: {
    name: t('Food-grade soybeans', 'Đậu nành thực phẩm'),
    app: t('Tofu and soy milk', 'Sản xuất đậu hũ và sữa đậu nành'),
    spec: [
      point(t('Variety and crop year', 'Giống và niên vụ'), t('Soybean variety, crop year and uniformity of seed size.', 'Giống đậu nành, niên vụ và độ đồng đều về cỡ hạt.')),
      point(t('Composition', 'Thành phần'), t('Protein content, moisture and the basis used to report protein.', 'Hàm lượng protein, độ ẩm và cơ sở tính hàm lượng protein.')),
      point(t('Processing sample', 'Mẫu thử'), t('Sample requirements for tofu or soy milk processing trials.', 'Quy cách mẫu để nhà máy đánh giá khả năng chế biến đậu hũ hoặc sữa đậu nành.')),
    ],
  },
  SOY_EDIBLE_OIL: {
    name: t('Soybeans for crushing', 'Đậu nành ép dầu'),
    app: t('Edible oil processing', 'Sản xuất dầu ăn'),
    spec: [
      point(t('Oil content', 'Hàm lượng dầu'), t('Oil and protein content reported on the same moisture basis.', 'Hàm lượng dầu và protein trên cùng cơ sở độ ẩm.')),
      point(t('Bean quality', 'Chất lượng hạt'), t('Moisture, damaged beans and foreign material.', 'Độ ẩm, tỷ lệ hạt hư hỏng và tạp chất.')),
      point(t('Delivery', 'Giao nhận'), t('Lot size, loading point and delivery window for the crushing plant.', 'Khối lượng theo lô, điểm xếp hàng và kỳ giao dự kiến cho nhà máy ép dầu.')),
    ],
  },
};

const PRODUCTS = {
  corn: { name: t('U.S. corn', 'Ngô hạt Mỹ'), text: t('For food milling and animal feed production.', 'Xay bột thực phẩm và sản xuất thức ăn chăn nuôi.'), photo: 'kernels', uses: ['CORN_FOOD', 'CORN_FEED'], words: 'maize grain bắp ngũ cốc' },
  soy: { name: t('U.S. soybeans', 'Đậu nành Mỹ'), text: t('For tofu, soy milk and edible oil processing.', 'Chế biến đậu hũ, sữa đậu nành và ép dầu ăn.'), photo: 'soybeans', uses: ['SOY_FOOD', 'SOY_EDIBLE_OIL'], words: 'soya grain đậu tương đỗ tương' },
};

const MARKETS = {
  us: {
    products: ['corn', 'soy'],
    country: t('United States', 'Hoa Kỳ'),
    // The country as the records of the commercial team write it.
    origin: 'United States',
    summary: t('Corn and soybeans', 'Ngô và đậu nành'),
    hero: 'virginia',
    fields: ['dakota', 'indiana', 'silo'],
    seo: {
      title: t('U.S. Corn and Soybeans for Vietnam Processors', 'Ngô và đậu nành nhập khẩu từ Mỹ cho nhà máy'),
      description: t('Specifications to agree for U.S. corn and soybeans: food milling, feed, tofu, soy milk and edible oil, with Non-GMO and GMO status reviewed for each lot.',
        'Quy cách cần thống nhất khi mua ngô, đậu nành Mỹ: xay bột, thức ăn chăn nuôi, đậu hũ, ép dầu. Tình trạng Non-GMO, GMO xem theo từng lô.'),
    },
    crumb: t('Imports from the U.S.', 'Nhập khẩu từ Mỹ'),
    h1: t('U.S. corn and soybeans for Vietnam', 'Ngô và đậu nành nhập khẩu từ Mỹ'),
    lead: t(`${BRAND} is developing U.S. corn and soybean sources for food processors, oil crushers and feed mills in Vietnam.`,
      `${BRAND} đang tìm nguồn ngô hạt và đậu nành Mỹ cho các nhà máy chế biến thực phẩm, ép dầu và sản xuất thức ăn chăn nuôi tại Việt Nam.`),
    place: t('U.S. loading point', 'Điểm xếp hàng tại Mỹ'),
    supplier: t('U.S. supplier', 'Nhà cung cấp Mỹ'),
    // The two buttons that open the dialog for one side of the trade.
    action: {
      open: { buyer: t('Submit a purchase inquiry', 'Gửi nhu cầu thu mua'), supplier: t('Submit a supplier offer', 'Chào hàng từ Mỹ') },
      closed: { buyer: t('Buyer’s checklist', 'Phiếu quy cách bên mua'), supplier: t('U.S. supplier’s checklist', 'Phiếu quy cách nhà cung cấp Mỹ') },
    },
    partners: {
      title: t(`Trading with ${BRAND}`, `Giao dịch cùng ${BRAND}`),
      text: t(`HMV Global organises international B2B trade from Ho Chi Minh City. ${BRAND}, its agricultural brand, is the commercial contact for both sides: it clarifies the requirement, compares specifications and documents, and coordinates supply.`,
        `HMV Global tổ chức thương mại B2B quốc tế từ TP. Hồ Chí Minh. ${BRAND}, thương hiệu nông sản của HMV, là đầu mối thương mại cho cả hai bên: làm rõ nhu cầu, đối chiếu quy cách và hồ sơ, phối hợp nguồn cung.`),
      prepare: t('What to prepare', 'Cần chuẩn bị'),
      next: t('What HMV does next', 'HMV làm gì tiếp theo'),
      sides: [
        {
          id: 'buyer',
          title: t('Buyers in Vietnam', 'Doanh nghiệp mua tại Việt Nam'),
          text: t('Food processors, feed mills and oil crushers that need U.S. corn or soybeans to a specification.', 'Nhà máy thực phẩm, thức ăn chăn nuôi và ép dầu cần ngô hoặc đậu nành Mỹ theo quy cách.'),
          prepare: [
            t('End use and quality specification', 'Mục đích sử dụng và quy cách chất lượng'),
            t('Non-GMO required, GMO accepted, or not decided yet', 'Yêu cầu Non-GMO, chấp nhận GMO hoặc chưa xác định'),
            t('First volume, place of delivery and delivery window', 'Khối lượng lô đầu, nơi nhận và kỳ giao hàng'),
          ],
          next: t('HMV clarifies the specification with you, then compares it with the documents of U.S. suppliers. Price and delivery terms come after that, lot by lot.',
            'HMV làm rõ quy cách với bạn, sau đó đối chiếu với hồ sơ của nhà cung cấp Mỹ. Giá và điều kiện giao hàng được trao đổi sau bước này, theo từng lô.'),
        },
        {
          id: 'supplier',
          title: t('U.S. producers, elevators and exporters', 'Nhà sản xuất, kho ngũ cốc và nhà xuất khẩu Mỹ'),
          text: t('Corn for food milling and feed; soybeans for tofu, soy milk and crushing. Non-GMO and GMO are offered separately.', 'Ngô cho xay bột và thức ăn chăn nuôi, đậu nành cho đậu hũ, sữa đậu nành và ép dầu. Hàng Non-GMO và GMO được chào riêng.'),
          prepare: [
            t('Grade, crop year and a recent inspection or laboratory report', 'Cấp hạng, niên vụ và kết quả giám định hoặc kiểm nghiệm gần nhất'),
            t('GM status, with lot test results or identity preservation (IP) records', 'Tình trạng biến đổi gen, kèm kết quả kiểm nghiệm theo lô hoặc hồ sơ bảo toàn nhận dạng (IP)'),
            t('Loading point, minimum lot, packing and shipment window', 'Điểm xếp hàng, khối lượng tối thiểu mỗi lô, cách đóng hàng và kỳ giao'),
          ],
          next: t('HMV compares your offer with what buyers in Vietnam specify, then comes back to you with questions or a sample request.',
            'HMV đối chiếu hồ sơ chào hàng với quy cách của bên mua tại Việt Nam, sau đó phản hồi bằng câu hỏi hoặc yêu cầu gửi mẫu.'),
        },
      ],
      note: t('A requirement or an offer is not an order: neither side is committed by it.', 'Nhu cầu hoặc hồ sơ chào hàng chưa phải là đơn hàng và chưa ràng buộc bên nào.'),
    },
    // What HMV AgriTrade's own page and the corridor of this market say of it while its page is open; before that, their own words
    // (data/ecosystem). The open one is the owner's wording, and the lead of this page too.
    notice: {
      open: {
        title: t('U.S. corn and soybeans', 'Ngô và đậu nành từ Hoa Kỳ'),
        text: t(`${BRAND} welcomes sourcing inquiries from buyers in Vietnam and offers from U.S. corn and soybean suppliers. Specifications, quantities and delivery terms are confirmed for each lot.`,
          `${BRAND} tiếp nhận nhu cầu thu mua tại Việt Nam và hồ sơ chào hàng ngô, đậu nành từ Hoa Kỳ. Quy cách, sản lượng và điều kiện giao hàng được xác nhận theo từng lô.`),
        link: t('Send a requirement or an offer', 'Gửi nhu cầu hoặc chào hàng'),
      },
      closed: {
        title: t('U.S. corn and soybeans', 'Ngô và đậu nành từ Hoa Kỳ'),
        text: t(`U.S. sourcing is in development. ${BRAND} publishes the specifications to agree for corn and soybeans, by application; it does not take U.S. buying or supply requests through this website yet.`,
          `Nguồn hàng Hoa Kỳ đang trong giai đoạn phát triển. ${BRAND} giới thiệu quy cách ngô và đậu nành cần thống nhất theo từng ứng dụng, và chưa tiếp nhận yêu cầu mua hoặc chào hàng từ Hoa Kỳ qua website này.`),
        link: t('See the specifications', 'Xem quy cách'),
      },
    },
    fieldsText: t('Reference photographs of U.S. farming. They do not show HMV’s own farms, goods in stock or a signed supplier.',
      'Ảnh tư liệu về nông nghiệp Mỹ. Ảnh không thể hiện trang trại của HMV, hàng có sẵn hay nhà cung cấp đã ký hợp đồng.'),
    open: point(t('Is HMV taking U.S. import orders?', 'HMV đã nhận đơn nhập khẩu từ Mỹ chưa?'),
      t('Not yet. U.S. sourcing is under development. You can review and print the points to specify for each application.', 'Chưa. Nguồn hàng Hoa Kỳ đang trong giai đoạn phát triển. Bạn có thể xem và in các chỉ tiêu cần thống nhất cho từng ứng dụng.')),
    // The same question once HMV takes inquiries here (next/inquiry/intake.js).
    taking: point(t('Is HMV taking U.S. import orders?', 'HMV đã nhận đơn nhập khẩu từ Mỹ chưa?'),
      t(`Not orders yet. U.S. sourcing is under development. You can send a buying requirement or introduce your supply here, and ${BRAND} reviews it.`, `Chưa nhận đơn. Nguồn hàng Hoa Kỳ đang trong giai đoạn phát triển. Bạn có thể gửi nhu cầu thu mua hoặc giới thiệu nguồn hàng tại đây để ${BRAND} xem xét.`)),
  },
};

const PAGE = {
  products: { title: t('Products', 'Danh mục nguyên liệu'), search: t('Product, end use or Non-GMO', 'Tên hàng, ứng dụng, Non-GMO'), view: t('View specifications', 'Xem quy cách'), none: t('No matching product.', 'Không tìm thấy mặt hàng phù hợp.'), clear: t('Clear search', 'Xóa tìm kiếm'), found: t(n => `${n} products`, n => `${n} mặt hàng`) },
  gmo: {
    // On a product card, and above the results of a search that asks for it: a status is never a property of the product shown.
    card: t('Non-GMO, GMO or to be confirmed: stated by you, reviewed by HMV for each lot.', 'Non-GMO (không biến đổi gen), GMO (biến đổi gen) hoặc cần xác minh: bạn nêu rõ, HMV đối chiếu theo từng lô.'),
    asked: point(t('Non-GMO or GMO is confirmed for each lot', 'Non-GMO hay GMO được xác nhận theo từng lô'),
      t('The products below are not listed as Non-GMO or as GMO. Open one to state what you require as a buyer, or declare as a supplier.', 'Các mặt hàng dưới đây chưa được xếp là Non-GMO hay GMO. Mở từng mặt hàng để nêu yêu cầu của bên mua hoặc khai báo của bên bán.')),
    meaning: t('What each status asks for', 'Mỗi tình trạng cần những gì'),
    title: t('Non-GMO, GMO or to be confirmed', 'Non-GMO, GMO hay cần xác minh'),
    text: t('Food grade, U.S. origin and a photograph do not establish GM status. It is reviewed for each lot.', 'Hàng dùng cho thực phẩm, nguồn gốc Mỹ hay hình ảnh đều không xác định được tình trạng biến đổi gen. HMV xem xét theo từng lô.'),
    items: [
      point(t('Non-GMO', 'Non-GMO: không biến đổi gen'), t('Not genetically modified. Agree on the tolerance, the sampling, the test method (strip test or PCR) and the traceability records of the lot.', 'Thống nhất ngưỡng chấp nhận, cách lấy mẫu, phương pháp kiểm nghiệm (que thử nhanh hoặc PCR) và hồ sơ truy xuất của lô hàng.')),
      point(t('GMO', 'GMO: biến đổi gen'), t('Genetically modified. The technical documents must cover the end use you choose.', 'Hồ sơ kỹ thuật cần phù hợp với mục đích sử dụng đã chọn.')),
      point(t('To be confirmed', 'Cần xác minh'), t('The requirement is not decided, or the documents are not complete. A person at HMV reviews it before any other step.', 'Bên mua chưa xác định yêu cầu, hoặc hồ sơ chưa đủ. HMV xem xét trực tiếp trước các bước khác.')),
    ],
  },
  specs: { title: t('What to specify for each application', 'Quy cách theo từng ứng dụng'), text: t('Points the buyer and the supplier agree on before a quotation, with Non-GMO or GMO stated for each application.', 'Các chỉ tiêu bên mua và bên bán cần thống nhất trước khi báo giá. Non-GMO hay GMO được nêu riêng cho từng ứng dụng.') },
  fields: { title: t('From the field to the grain elevator', 'Từ cánh đồng đến kho ngũ cốc') },
  faq: {
    title: t('Frequently asked questions', 'Câu hỏi thường gặp'),
    items: [
      point(t('Can I see specifications before contacting HMV?', 'Có thể xem quy cách trước khi liên hệ không?'), t('Yes. Choose a product to see what to specify for each application, and print the checklist.', 'Có. Chọn mặt hàng để xem các chỉ tiêu của từng ứng dụng và in phiếu quy cách.')),
      point(t('Is food-grade grain always Non-GMO?', 'Nguyên liệu thực phẩm có mặc nhiên là Non-GMO?'), t('No. End use and GM status are separate. HMV compares the documents of each lot with the buyer’s requirement.', 'Không. Mục đích sử dụng và tình trạng biến đổi gen là hai việc riêng. HMV đối chiếu hồ sơ từng lô với yêu cầu của bên mua.')),
      point(t('Can a supplier offer both Non-GMO and GMO?', 'Có thể chào cả Non-GMO và GMO không?'), t('Yes, as separate offers. Identity preservation (IP) records address segregation and traceability. On their own they do not establish Non-GMO status.', 'Có, bằng hai hồ sơ riêng. Hồ sơ bảo toàn nhận dạng (IP) ghi nhận việc phân tách và truy xuất. Riêng hồ sơ IP chưa đủ xác nhận Non-GMO.')),
    ],
  },
  closing: { title: t(`Work with ${BRAND}`, 'Hợp tác thương mại'), text: t('One commercial contact for the buyer in Vietnam and the supplier in the U.S.', 'Một đầu mối thương mại cho bên mua tại Việt Nam và nhà cung cấp tại Mỹ.') },
  credits: t('Photo credits', 'Nguồn hình ảnh'),
  creditsNote: t('Photographs resized and converted for the web, cropped by the layout.', 'Ảnh được thu nhỏ, chuyển định dạng cho web và cắt theo khung hiển thị.'),
  enlarge: t('Enlarge photograph', 'Xem ảnh lớn'),
  close: t('Close', 'Đóng'),
  preview: t('Review copy. Nothing you enter is sent to HMV.', 'Bản xem trước. Thông tin bạn nhập không được gửi tới HMV.'),
  previewSends: t('Test copy with the intake on. What you send is recorded where this server is set to.', 'Bản thử đang bật tiếp nhận. Yêu cầu gửi tại đây được ghi theo cấu hình của máy chủ này.'),
  desk: {
    back: t('Back', 'Quay lại'),
    other: t('Tiếng Việt', 'English'),
    choose: {
      open: { buyer: t('Your buying requirement', 'Nhu cầu thu mua'), supplier: t('Your offer from the U.S.', 'Chào hàng từ Mỹ') },
      closed: { buyer: t('Buyer’s checklist', 'Phiếu quy cách bên mua'), supplier: t('U.S. supplier’s checklist', 'Phiếu quy cách nhà cung cấp Mỹ') },
    },
    chooseText: t('Product', 'Mặt hàng'),
    use: t('End use', 'Mục đích sử dụng'),
    role: t('Your role', 'Vai trò của doanh nghiệp'),
    buyer: t('Buyer in Vietnam', 'Bên mua tại Việt Nam'),
    status: {
      buyer: { title: t('Buyer requirement', 'Yêu cầu của bên mua'), NON: t('Require Non-GMO', 'Yêu cầu Non-GMO (không biến đổi gen)'), GM: t('Accept GMO', 'Chấp nhận GMO (biến đổi gen)'), UNKNOWN: t('Not decided yet', 'Chưa xác định yêu cầu') },
      supplier: { title: t('Supplier declaration', 'Khai báo của nhà cung cấp'), NON: t('Declare Non-GMO', 'Khai báo Non-GMO (không biến đổi gen)'), GM: t('Declare GMO', 'Khai báo GMO (biến đổi gen)'), UNKNOWN: t('Not verified yet', 'Chưa xác minh') },
    },
    note: t('A choice here is a requirement or a declaration, never a certificate.', 'Lựa chọn ở đây là yêu cầu hoặc khai báo, không phải chứng nhận.'),
    must: { use: t('Choose the end use.', 'Hãy chọn mục đích sử dụng.'), role: t('Choose your side of the trade.', 'Hãy chọn vai trò của doanh nghiệp.'), status: t('Choose one of the three.', 'Hãy chọn một trong ba mục.') },
    print: t('Print checklist', 'In phiếu quy cách'),
    paper: t('Checklist for discussion. It is not an offer, an order or a certificate.', 'Phiếu tham khảo để trao đổi quy cách. Phiếu không phải chào giá, đơn hàng hay chứng nhận.'),
    closed: t('HMV is not taking U.S. import inquiries through this page yet.', 'HMV chưa tiếp nhận yêu cầu nhập khẩu từ Mỹ qua trang này.'),
    prepare: { open: t('Continue', 'Tiếp tục'), buyer: t('Prepare a buying request', 'Soạn yêu cầu thu mua'), supplier: t('Prepare an offer', 'Soạn hồ sơ chào hàng') },
    sent: t(`Sent to ${BRAND}`, `Đã gửi tới ${BRAND}`),
  },
};

const MENU = {
  label: t('Import/Export', 'Xuất nhập khẩu'),
  exports: t('Exports', 'Xuất khẩu'),
  exportsText: t('Vietnamese agricultural products', 'Danh mục nông sản Việt Nam'),
  imports: t('Imports', 'Nhập khẩu'),
};

export const MARKET_IDS = Object.keys(MARKETS);
export const importPath = id => `/ecosystem/agri-trade/imports/${id}`;
/** Market → product → applications, for the rules: ids only. */
export const APPLICATIONS_OF = Object.fromEntries(MARKET_IDS.map(id => [id, Object.fromEntries(MARKETS[id].products.map(p => [p, PRODUCTS[p].uses]))]));

/** What a product is found by, on the page of either language: its names and applications in both, and what else it is called. */
const wordsOf = ({ name, text, uses, words }) => ['en', 'vi'].flatMap(lang => [name, text, ...uses.flatMap(use => [USES[use].name, USES[use].app])].map(say => say(lang))).concat(words).join(' ');

/** Everything the page of `market` says, in `lang`. */
export function importCopy(lang, market) {
  const { products, ...entry } = MARKETS[market];
  return {
    ...resolve(PAGE, lang),
    market: { id: market, ...resolve(entry, lang) },
    items: products.map(id => ({ id, ...resolve({ ...PRODUCTS[id], uses: PRODUCTS[id].uses.map(use => ({ id: use, ...USES[use] })) }, lang), words: wordsOf(PRODUCTS[id]) })),
  };
}

export const importMeta = (lang, market) => resolve(MARKETS[market].seo, lang);

/** What HMV AgriTrade's own page and the market's corridor say of the market while its page is open (`notice` above). */
export const importNotice = (lang, market, intake) => {
  const { link, ...notice } = resolve(MARKETS[market].notice[intake ? 'open' : 'closed'], lang);
  return { ...notice, link: { to: importPath(market), label: link } };
};

/** The two directions of HMV AgriTrade's trade; `open`: the markets whose page may be shown. */
export const tradeMenu = (lang, open) => ({
  ...resolve(MENU, lang),
  markets: open.map(id => ({ to: importPath(id), name: resolve(MARKETS[id].country, lang), text: resolve(MARKETS[id].summary, lang) })),
});

/** English names for the commercial team's records. */
export const namesOfUse = id => resolve({ name: USES[id].name, app: USES[id].app }, 'en');
export const marketOrigin = id => MARKETS[id].origin;
