import { resolve } from './localized.js';

// What HMV AgriTrade is preparing to bring into Vietnam, by market of origin. Direction, origin, product, application and role are
// kept apart: a market is an entry of MARKETS (its page is /ecosystem/agri-trade/imports/<id>), a product an entry of PRODUCTS, an
// application an entry of USES with what is agreed for it. The menu, the page, the search and the intake
// (features/agri-imports/contract.js) read these lists; a new entry needs no new component. No stock, price, minimum
// order, duty or certificate is stated: none is confirmed. Photographs: data/agriImportPhotos.js.

const t = (en, vi) => lang => (lang === 'vi' ? vi : en);
const point = (title, text) => ({ title, text });

const USES = {
  CORN_FOOD: {
    name: t('Food-grade corn', 'Ngô thực phẩm'),
    app: t('Food milling and processing', 'Xay bột và chế biến thực phẩm'),
    spec: [
      point(t('Kernel characteristics', 'Đặc tính hạt'), t('Kernel color, hardness and uniformity for the intended milling process.', 'Màu sắc, độ cứng và độ đồng đều theo yêu cầu xay xát.')),
      point(t('Milling specifications', 'Quy cách xay'), t('Moisture, broken kernels and foreign material against mill specifications.', 'Độ ẩm, tỷ lệ hạt vỡ và tạp chất theo quy cách của nhà máy.')),
      point(t('Testing', 'Kiểm nghiệm'), t('Test parameters and sample requirements for food processing trials.', 'Chỉ tiêu kiểm nghiệm và yêu cầu mẫu để đánh giá khả năng chế biến thực phẩm.')),
    ],
  },
  CORN_FEED: {
    name: t('Yellow feed corn', 'Ngô hạt vàng làm thức ăn chăn nuôi'),
    app: t('Feed manufacturing', 'Sản xuất thức ăn chăn nuôi'),
    spec: [
      point(t('Grade and test weight', 'Cấp hạng và dung trọng'), t('Yellow corn grade, test weight and the units used in the report.', 'Cấp hạng ngô vàng, dung trọng và đơn vị đo ghi trong hồ sơ.')),
      point(t('Grain quality', 'Chất lượng hạt'), t('Moisture, broken corn and foreign material.', 'Độ ẩm, tỷ lệ hạt vỡ và tạp chất.')),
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
  corn: { name: t('U.S. corn', 'Ngô hạt Mỹ'), text: t('For food milling and animal feed production.', 'Xay bột thực phẩm và sản xuất thức ăn chăn nuôi.'), photo: 'kernels', uses: ['CORN_FOOD', 'CORN_FEED'], words: 'maize grain ngô bắp ngũ cốc' },
  soy: { name: t('U.S. soybeans', 'Đậu nành Mỹ'), text: t('For tofu, soy milk and edible oil processing.', 'Chế biến đậu hũ, sữa đậu nành và ép dầu ăn.'), photo: 'soybeans', uses: ['SOY_FOOD', 'SOY_EDIBLE_OIL'], words: 'soya bean crushing đậu tương đậu nành' },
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
    lead: t('HMV AgriTrade is developing U.S. corn and soybean sources for food processors, oil crushers and feed mills in Vietnam.',
      'HMV AgriTrade đang tìm nguồn ngô hạt và đậu nành Mỹ cho các nhà máy chế biến thực phẩm, ép dầu và sản xuất thức ăn chăn nuôi tại Việt Nam.'),
    supply: t('Supply HMV', 'Chào hàng từ Mỹ'),
    place: t('U.S. loading point', 'Điểm xếp hàng tại Mỹ'),
    supplier: t('U.S. supplier', 'Nhà cung cấp Mỹ'),
    partner: {
      buyer: t('I buy for a plant in Vietnam', 'Tôi cần mua nguyên liệu Mỹ'),
      supplier: t('I supply U.S. crops', 'Tôi là nhà cung cấp tại Mỹ'),
    },
    fieldsText: t('Reference photographs of U.S. farming. They do not show HMV’s own farms, goods in stock or a signed supplier.',
      'Ảnh tư liệu về nông nghiệp Mỹ. Ảnh không thể hiện trang trại của HMV, hàng có sẵn hay nhà cung cấp đã ký hợp đồng.'),
    open: point(t('Is HMV taking U.S. import orders?', 'HMV đã nhận đơn nhập khẩu từ Mỹ chưa?'),
      t('Not yet. U.S. sourcing is under development. You can review and print the points to specify for each application.', 'Chưa. Nguồn hàng Hoa Kỳ đang trong giai đoạn phát triển. Bạn có thể xem và in các chỉ tiêu cần thống nhất cho từng ứng dụng.')),
    // The same question once HMV takes inquiries here (next/inquiry/intake.js).
    taking: point(t('Is HMV taking U.S. import orders?', 'HMV đã nhận đơn nhập khẩu từ Mỹ chưa?'),
      t('Not orders yet. U.S. sourcing is under development. You can send a buying requirement or introduce your supply here, and HMV AgriTrade reviews it.', 'Chưa nhận đơn. Nguồn hàng Hoa Kỳ đang trong giai đoạn phát triển. Bạn có thể gửi nhu cầu thu mua hoặc giới thiệu nguồn hàng tại đây để HMV AgriTrade xem xét.')),
  },
};

const PAGE = {
  explore: t('Explore products', 'Xem sản phẩm'),
  products: { title: t('Products', 'Danh mục nguyên liệu'), search: t('Search by product or end use', 'Tìm theo tên hàng, ứng dụng'), view: t('View specifications', 'Xem quy cách'), none: t('No matching product.', 'Không tìm thấy mặt hàng phù hợp.'), clear: t('Clear search', 'Xóa tìm kiếm'), found: t(n => `${n} products`, n => `${n} mặt hàng`) },
  gmo: {
    title: t('Non-GMO, GMO or to be confirmed', 'Non-GMO, GMO hay cần xác minh'),
    text: t('Food grade, U.S. origin and a photograph do not establish GM status. It is reviewed for each lot.', 'Hàng dùng cho thực phẩm, nguồn gốc Mỹ hay hình ảnh đều không xác định được tình trạng biến đổi gen. HMV xem xét theo từng lô.'),
    items: [
      point(t('Non-GMO', 'Non-GMO: không biến đổi gen'), t('Not genetically modified. Agree on the tolerance, the test method and the traceability records of the lot.', 'Thống nhất ngưỡng chấp nhận, phương pháp kiểm nghiệm và hồ sơ truy xuất của lô hàng.')),
      point(t('GMO', 'GMO: biến đổi gen'), t('Genetically modified. The technical documents must cover the end use you choose.', 'Hồ sơ kỹ thuật cần phù hợp với mục đích sử dụng đã chọn.')),
      point(t('To be confirmed', 'Cần xác minh'), t('The status is not known yet. A person at HMV reviews the documents before anything else.', 'Chưa rõ tình trạng. Hồ sơ cần được HMV xem xét trực tiếp trước các bước khác.')),
    ],
  },
  specs: { title: t('What to specify for each application', 'Quy cách theo từng ứng dụng'), text: t('Points the buyer and the supplier agree on before a quotation.', 'Các chỉ tiêu bên mua và bên bán cần thống nhất trước khi báo giá.') },
  fields: { title: t('From the field to the grain elevator', 'Từ cánh đồng đến kho ngũ cốc') },
  faq: {
    title: t('Frequently asked questions', 'Câu hỏi thường gặp'),
    items: [
      point(t('Can I see specifications before contacting HMV?', 'Có thể xem quy cách trước khi liên hệ không?'), t('Yes. Choose a product to see what to specify for each application, and print the checklist.', 'Có. Chọn mặt hàng để xem các chỉ tiêu của từng ứng dụng và in phiếu quy cách.')),
      point(t('Is food-grade grain always Non-GMO?', 'Nguyên liệu thực phẩm có mặc nhiên là Non-GMO?'), t('No. End use and GM status are separate. HMV compares the documents of each lot with the buyer’s requirement.', 'Không. Mục đích sử dụng và tình trạng biến đổi gen là hai việc riêng. HMV đối chiếu hồ sơ từng lô với yêu cầu của bên mua.')),
      point(t('Can a supplier offer both Non-GMO and GMO?', 'Có thể chào cả Non-GMO và GMO không?'), t('Yes, as separate offers. Identity preservation (IP) records address segregation and traceability. On their own they do not establish Non-GMO status.', 'Có, bằng hai hồ sơ riêng. Hồ sơ bảo toàn nhận dạng (IP) ghi nhận việc phân tách và truy xuất. Riêng hồ sơ IP chưa đủ xác nhận Non-GMO.')),
    ],
  },
  closing: { title: t('Work with HMV AgriTrade', 'Hợp tác thương mại'), text: t('HMV is the trading contact for both sides.', 'HMV là đầu mối giao dịch cho cả hai bên.') },
  credits: t('Photo credits', 'Nguồn hình ảnh'),
  creditsNote: t('Photographs resized and converted for the web, cropped by the layout.', 'Ảnh được thu nhỏ, chuyển định dạng cho web và cắt theo khung hiển thị.'),
  enlarge: t('Enlarge photograph', 'Xem ảnh lớn'),
  close: t('Close', 'Đóng'),
  preview: t('Preview. Nothing you enter is sent to HMV.', 'Bản xem trước. Thông tin bạn nhập không được gửi tới HMV.'),
  desk: {
    back: t('Back', 'Quay lại'),
    other: t('Tiếng Việt', 'English'),
    choose: { buyer: t('Buying requirements', 'Nhu cầu thu mua'), supplier: t('Introduce your supply', 'Giới thiệu nguồn hàng') },
    chooseText: t('Choose the product.', 'Chọn mặt hàng.'),
    use: t('End use', 'Mục đích sử dụng'),
    role: t('Your role', 'Vai trò của doanh nghiệp'),
    buyer: t('Buyer in Vietnam', 'Bên mua tại Việt Nam'),
    status: {
      buyer: { title: t('Buyer requirement', 'Yêu cầu của bên mua'), NON: t('Require Non-GMO', 'Yêu cầu Non-GMO'), GM: t('Accept GMO', 'Chấp nhận GMO'), UNKNOWN: t('To be confirmed', 'Cần xác minh') },
      supplier: { title: t('Supplier declaration', 'Khai báo của nhà cung cấp'), NON: t('Declare Non-GMO', 'Khai báo Non-GMO'), GM: t('Declare GMO', 'Khai báo GMO'), UNKNOWN: t('To be confirmed', 'Cần xác minh') },
    },
    note: t('A choice here is a requirement or a declaration, never a certificate.', 'Lựa chọn ở đây là yêu cầu hoặc khai báo, không phải chứng nhận.'),
    must: t('Choose Non-GMO, GMO or To be confirmed.', 'Hãy chọn Non-GMO, GMO hoặc Cần xác minh.'),
    print: t('Print checklist', 'In phiếu quy cách'),
    paper: t('Checklist for discussion. It is not an offer, an order or a certificate.', 'Phiếu tham khảo để trao đổi quy cách. Phiếu không phải chào giá, đơn hàng hay chứng nhận.'),
    closed: t('HMV is not taking U.S. import inquiries through this page yet.', 'HMV chưa tiếp nhận yêu cầu nhập khẩu từ Mỹ qua trang này.'),
    prepare: { buyer: t('Prepare a buying request', 'Soạn yêu cầu thu mua'), supplier: t('Prepare an offer', 'Soạn hồ sơ chào hàng') },
  },
};

const MENU = {
  label: t('Import and export', 'Xuất nhập khẩu'),
  exports: t('Exports', 'Xuất khẩu'),
  exportsText: t('Vietnamese agricultural products', 'Danh mục nông sản Việt Nam'),
  imports: t('Imports', 'Nhập khẩu'),
};

export const MARKET_IDS = Object.keys(MARKETS);
export const importPath = id => `/ecosystem/agri-trade/imports/${id}`;
/** Market → product → applications, for the rules: ids only. */
export const APPLICATIONS_OF = Object.fromEntries(MARKET_IDS.map(id => [id, Object.fromEntries(MARKETS[id].products.map(p => [p, PRODUCTS[p].uses]))]));

/** Everything the page of `market` says, in `lang`. */
export function importCopy(lang, market) {
  const { products, ...entry } = MARKETS[market];
  return {
    ...resolve(PAGE, lang),
    market: { id: market, ...resolve(entry, lang) },
    items: products.map(id => ({ id, ...resolve({ ...PRODUCTS[id], uses: PRODUCTS[id].uses.map(use => ({ id: use, ...USES[use] })) }, lang) })),
  };
}

export const importMeta = (lang, market) => resolve(MARKETS[market].seo, lang);

/** The two directions of HMV AgriTrade's trade; `open`: the markets whose page may be shown. */
export const tradeMenu = (lang, open) => ({
  ...resolve(MENU, lang),
  markets: open.map(id => ({ to: importPath(id), name: resolve(MARKETS[id].country, lang), text: resolve(MARKETS[id].summary, lang) })),
});

/** English names for the commercial team's records. */
export const namesOfUse = id => resolve({ name: USES[id].name, app: USES[id].app }, 'en');
export const marketOrigin = id => MARKETS[id].origin;
