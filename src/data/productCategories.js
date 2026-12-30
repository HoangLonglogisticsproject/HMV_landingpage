// The product groups of the HMV Global AgriTrade catalogue (/products/<category>, i18n/routes.js CATEGORY_SLUG_VI) and the copy of
// the catalogue page (CATALOGUE_PATH there). The products themselves, their specification points and their pages are data/hmv.js
// `products`, data/productPages.js and data/passion-fruit; each product is in exactly one group. `leads`: the opening of a
// product page without a design of its own (views/products/ProductView.jsx).
//
// Trade knowledge only: what a buyer specifies for each product and which documents a market may ask for. No limit, figure,
// price, certification, volume or season is stated: they are agreed for the lot and the destination.
import { resolve } from './localized.js';

const t = (en, vi) => lang => ({ en, vi })[lang];
const point = (title, text) => ({ title, text });

const CATEGORIES = [
  {
    id: 'fresh-fruit',
    products: ['passion-fruit', 'bananas', 'dragon-fruit'],
    name: t('Fresh fruit', 'Trái cây tươi'),
    title: t('Fresh fruit from Vietnam for importers and distributors', 'Trái cây tươi Việt Nam cho nhà nhập khẩu và phân phối'),
    summary: t(
      'Golden passion fruit, Cavendish bananas and dragon fruit, packed for export, kitchens or retail.',
      'Chanh dây vàng, chuối Cavendish và thanh long, đóng gói cho xuất khẩu, bếp hoặc bán lẻ.',
    ),
    lead: t(
      'Golden passion fruit, Cavendish bananas and dragon fruit for importers, distributors and foodservice buyers. Fresh fruit is bought on maturity, size and pack, and judged on how it arrives, so those points are agreed first.',
      'Chanh dây vàng, chuối Cavendish và thanh long cho nhà nhập khẩu, phân phối và đơn vị ẩm thực. Trái cây tươi được mua theo độ chín, kích cỡ, quy cách đóng gói và được đánh giá khi hàng đến nơi, nên các điểm này được thống nhất trước tiên.',
    ),
    specify: {
      'passion-fruit': t(
        'Skin colour and maturity at loading, fruit size, pack for export, kitchen or retail, storage temperature.',
        'Màu vỏ và độ chín khi xếp hàng, kích cỡ trái, quy cách cho xuất khẩu, bếp hay bán lẻ, nhiệt độ bảo quản.',
      ),
      bananas: t(
        'Hands or clusters, finger length and calibre, green maturity at loading, carton weight, ripening plan at destination.',
        'Nải hay cụm, chiều dài và đường kính quả, độ xanh khi xếp hàng, trọng lượng thùng, kế hoạch dú chín tại nơi đến.',
      ),
      'dragon-fruit': t(
        'White or red flesh, fruit weight and grade, condition of the scales, carton and liner, treatment the destination asks for.',
        'Ruột trắng hay đỏ, trọng lượng và phân hạng trái, tình trạng tai lá, thùng và lót, biện pháp xử lý mà thị trường đến yêu cầu.',
      ),
    },
    leads: {
      bananas: t(
        'Cavendish bananas from Vietnam for importers, ripening rooms and fruit distributors. The fruit leaves green and ripens at destination, so maturity at loading, the carton and the cold chain are agreed before the price.',
        'Chuối Cavendish Việt Nam cho nhà nhập khẩu, kho dú chín và nhà phân phối trái cây. Chuối rời vườn khi còn xanh và chín tại nơi đến, nên độ chín khi xếp hàng, quy cách thùng và chuỗi lạnh được thống nhất trước khi bàn giá.',
      ),
      'dragon-fruit': t(
        'Dragon fruit from Vietnam with white or red flesh, for importers and distributors. Buyers set the flesh colour, the fruit weight and the condition of the scales; some destinations also require a plant-health treatment before entry.',
        'Thanh long Việt Nam ruột trắng hoặc ruột đỏ cho nhà nhập khẩu và phân phối. Người mua chọn màu ruột, trọng lượng trái và tình trạng tai lá; một số thị trường còn yêu cầu xử lý kiểm dịch thực vật trước khi nhập khẩu.',
      ),
    },
    documents: [
      point(t('Phytosanitary certificate', 'Giấy chứng nhận kiểm dịch thực vật'), t(
        'Issued by the plant-protection authority of the exporting country when the destination requires it.',
        'Do cơ quan bảo vệ thực vật nước xuất khẩu cấp khi thị trường đến yêu cầu.',
      )),
      point(t('Growing-area and packing-house codes', 'Mã số vùng trồng và cơ sở đóng gói'), t(
        'Some markets accept fruit only from registered growing areas and packing houses: which registration applies is checked before a quotation.',
        'Một số thị trường chỉ nhận trái cây từ vùng trồng và cơ sở đóng gói đã đăng ký: yêu cầu nào áp dụng được kiểm tra trước khi báo giá.',
      )),
      point(t('Residue limits', 'Giới hạn dư lượng'), t(
        'Maximum residue levels differ by market; the limit that applies is written into the test plan.',
        'Mức dư lượng tối đa khác nhau giữa các thị trường; giới hạn áp dụng được ghi vào kế hoạch kiểm nghiệm.',
      )),
      point(t('Temperature on the way', 'Nhiệt độ trên đường vận chuyển'), t(
        'The set point and the temperature logger are agreed with the carrier for a refrigerated load.',
        'Nhiệt độ cài đặt và thiết bị ghi nhiệt được thống nhất với đơn vị vận chuyển cho lô hàng lạnh.',
      )),
    ],
    guides: ['passion-fruit-eu', 'tropical-logistics', 'fob-cif-buyer-guide'],
  },
  {
    id: 'spices-cashew-nuts',
    products: ['spices', 'nuts'],
    name: t('Spices & cashew nuts', 'Gia vị & hạt điều'),
    title: t('Vietnamese spices and cashew nuts for food manufacturers and distributors', 'Gia vị và hạt điều Việt Nam cho nhà sản xuất thực phẩm và nhà phân phối'),
    summary: t(
      'Pepper, cinnamon, star anise and cashew kernels, matched to a grade, a recipe or a process.',
      'Tiêu, quế, hồi và nhân điều, phù hợp với phân hạng, công thức hoặc quy trình sản xuất.',
    ),
    lead: t(
      'Pepper, cinnamon, star anise and cashew kernels for food manufacturers, packers and distributors. These are dry goods that travel well; what separates two offers is the grade, the cleaning and the food-safety tests behind them.',
      'Tiêu, quế, hồi và nhân điều cho nhà sản xuất thực phẩm, đơn vị đóng gói và nhà phân phối. Đây là hàng khô dễ vận chuyển; điều tạo khác biệt giữa hai chào hàng là phân hạng, độ sạch và kết quả kiểm nghiệm an toàn thực phẩm đi kèm.',
    ),
    specify: {
      spices: t(
        'Variety and form (whole, broken or ground), density or grade, moisture, cleaning and heat treatment, food-safety tests, packing.',
        'Loại và dạng (nguyên, vỡ hay xay), dung trọng hoặc phân hạng, độ ẩm, làm sạch và xử lý nhiệt, kiểm nghiệm an toàn thực phẩm, đóng gói.',
      ),
      nuts: t(
        'Kernel grade (whole, splits or pieces) and colour, moisture, defect tolerance, vacuum or bulk packing, allergen statement.',
        'Phân hạng nhân (nguyên, vỡ đôi hay vỡ mảnh) và màu sắc, độ ẩm, tỷ lệ lỗi cho phép, hút chân không hay đóng xá, công bố dị ứng.',
      ),
    },
    leads: {
      spices: t(
        'Vietnamese pepper, cinnamon and star anise for spice packers and food manufacturers. Whole, broken or ground, a lot is bought on its grade, its moisture and the food-safety tests the market asks for.',
        'Tiêu, quế và hồi Việt Nam cho đơn vị đóng gói gia vị và nhà sản xuất thực phẩm. Dù ở dạng nguyên, vỡ hay xay, mỗi lô được mua theo phân hạng, độ ẩm và kiểm nghiệm an toàn thực phẩm mà thị trường yêu cầu.',
      ),
      nuts: t(
        'Cashew kernels from Vietnam for roasters, snack and confectionery makers and distributors. Grade decides the price, so the kernel size, the colour and the share of broken pieces are settled first.',
        'Nhân điều Việt Nam cho nhà rang, nhà sản xuất snack, bánh kẹo và nhà phân phối. Phân hạng quyết định giá, nên kích cỡ nhân, màu sắc và tỷ lệ vỡ được thống nhất trước tiên.',
      ),
    },
    documents: [
      point(t('Food-safety analysis', 'Kiểm nghiệm an toàn thực phẩm'), t(
        'Microbiology, pesticide residues, heavy metals and aflatoxin are the usual questions; the limits are those of the destination market.',
        'Vi sinh, dư lượng thuốc bảo vệ thực vật, kim loại nặng và aflatoxin là các chỉ tiêu thường được hỏi; giới hạn theo quy định của thị trường đến.',
      )),
      point(t('Phytosanitary and fumigation certificates', 'Chứng thư kiểm dịch và hun trùng'), t(
        'Often requested for dried plant products: the treatment and its wording are agreed before packing.',
        'Thường được yêu cầu với sản phẩm thực vật khô: biện pháp xử lý và nội dung chứng thư được thống nhất trước khi đóng gói.',
      )),
      point(t('Reference sample', 'Mẫu đối chứng'), t(
        'A sample approved before shipment becomes the reference the lot is compared with.',
        'Mẫu được duyệt trước khi giao là căn cứ để đối chiếu lô hàng.',
      )),
      point(t('Certificate of origin', 'Giấy chứng nhận xuất xứ (C/O)'), t(
        'Needed when the importer claims a preferential duty: the form depends on the trade agreement.',
        'Cần khi nhà nhập khẩu muốn hưởng thuế ưu đãi: mẫu C/O tùy theo hiệp định thương mại.',
      )),
    ],
    guides: ['supplier-quotation-guide', 'supply-agreement-guide'],
  },
  {
    id: 'cassava-starch',
    products: ['dried-cassava-chips', 'tapioca-starch'],
    name: t('Cassava & starch', 'Sắn & tinh bột sắn'),
    title: t('Dried cassava chips and tapioca starch from Vietnam for industrial buyers', 'Sắn lát khô và tinh bột sắn Việt Nam cho người mua công nghiệp'),
    summary: t(
      'Dried cassava chips for feed, starch and bioethanol plants; tapioca starch for food and industrial use.',
      'Sắn lát khô cho nhà máy thức ăn chăn nuôi, tinh bột và bioethanol; tinh bột sắn cho thực phẩm và công nghiệp.',
    ),
    lead: t(
      'Two products from the same root, bought for different reasons. Dried cassava chips are a raw material for animal feed, starch processing and bioethanol; tapioca starch is a processed ingredient for food and industrial use. This page helps you choose and specify the right one.',
      'Hai sản phẩm từ cùng một loại củ nhưng phục vụ mục đích khác nhau. Sắn lát khô là nguyên liệu cho thức ăn chăn nuôi, chế biến tinh bột và bioethanol; tinh bột sắn là nguyên liệu đã chế biến cho thực phẩm và công nghiệp. Trang này giúp bạn chọn và nêu quy cách đúng loại cần mua.',
    ),
    specify: {
      'dried-cassava-chips': t(
        'Starch content, moisture, sand and silica, foreign matter, bulk or bagged loading, sampling point and test method.',
        'Hàm lượng tinh bột, độ ẩm, cát sạn, tạp chất, giao xá hay đóng bao, điểm lấy mẫu và phương pháp thử.',
      ),
      'tapioca-starch': t(
        'Food or industrial application, moisture, viscosity, whiteness, bag size and the tests your process needs.',
        'Ứng dụng thực phẩm hay công nghiệp, độ ẩm, độ nhớt, độ trắng, quy cách bao và các chỉ tiêu quy trình của bạn cần.',
      ),
    },
    leads: {
      'tapioca-starch': t(
        'Tapioca starch from Vietnam for food manufacturers and for industrial users such as paper, textile and adhesive makers. The application decides the specification, so begin with what the starch is for.',
        'Tinh bột sắn Việt Nam cho nhà sản xuất thực phẩm và đơn vị công nghiệp như giấy, dệt, keo dán. Ứng dụng quyết định quy cách, nên hãy bắt đầu từ mục đích sử dụng tinh bột.',
      ),
    },
    documents: [
      point(t('Independent analysis', 'Phân tích độc lập'), t(
        'One independent sample analysis of dried cassava chips is on the product page; each lot is tested as agreed in the contract.',
        'Một kết quả phân tích mẫu độc lập của sắn lát khô có trên trang sản phẩm; từng lô được kiểm nghiệm theo thỏa thuận trong hợp đồng.',
      )),
      point(t('Final weight and quality', 'Khối lượng và chất lượng quyết định'), t(
        'Whether weight and quality are final at loading or on arrival is written into the contract before the first shipment.',
        'Khối lượng và chất lượng lấy theo cảng xếp hay cảng đến được ghi rõ trong hợp đồng trước lô đầu tiên.',
      )),
      point(t('Phytosanitary and fumigation certificates', 'Chứng thư kiểm dịch và hun trùng'), t(
        'Usual for dried cassava in bulk: the treatment is agreed with the loading plan.',
        'Thường áp dụng cho sắn khô giao xá: biện pháp xử lý được thống nhất cùng kế hoạch xếp hàng.',
      )),
      point(t('Feed or food use', 'Dùng làm thức ăn chăn nuôi hay thực phẩm'), t(
        'The rules differ by intended use and destination, so the use is stated on the documents from the start.',
        'Quy định khác nhau theo mục đích sử dụng và thị trường đến, nên mục đích được nêu trên chứng từ ngay từ đầu.',
      )),
    ],
    guides: ['cassava-import-guide', 'cassava-quality-guide', 'cassava-ethanol-guide'],
  },
];

const CATALOGUE = {
  name: t('Products', 'Sản phẩm'),
  title: t('The HMV Global AgriTrade product catalogue', 'Danh mục sản phẩm HMV Global AgriTrade'),
  lead: t(
    'The agricultural products HMV supplies, in three groups. Open a product for its details and documents, check what to specify, then request a quotation.',
    'Các mặt hàng nông sản HMV cung ứng, chia theo ba nhóm. Mở từng sản phẩm để xem chi tiết và tài liệu, xem các điểm cần nêu quy cách, rồi gửi yêu cầu báo giá.',
  ),
  browse: t('Browse the catalogue', 'Xem danh mục sản phẩm'),
  all: t('All products', 'Tất cả sản phẩm'),
  quote: t('Request a quotation', 'Yêu cầu báo giá'),
  viewCategory: t('About this group', 'Xem nhóm hàng'),
  viewProduct: t('View product', 'Xem sản phẩm'),
  specifications: {
    title: t('What to specify for each product', 'Cần nêu quy cách gì cho từng sản phẩm'),
    text: t(
      'A quotation is only as precise as the request. These are the points HMV asks about; the values are agreed for each lot.',
      'Báo giá chỉ chính xác khi yêu cầu rõ ràng. Đây là các điểm HMV sẽ hỏi; giá trị cụ thể được thống nhất theo từng lô hàng.',
    ),
    product: t('Product', 'Sản phẩm'),
    points: t('Points to agree', 'Điểm cần thống nhất'),
  },
  documents: t('Documents and market access', 'Chứng từ và điều kiện vào thị trường'),
  guides: t('Read before you buy', 'Nên đọc trước khi mua'),
  others: t('Other product groups', 'Nhóm sản phẩm khác'),
  // Outside the catalogue: the request goes to HMV Global Sourcing.
  outside: {
    title: t('Not in the catalogue?', 'Chưa có trong danh mục?'),
    text: t(
      'HMV Global Sourcing looks for other B2B goods on request, agricultural or not.',
      'HMV Global Sourcing tìm nguồn theo yêu cầu cho các mặt hàng B2B khác, nông sản hoặc không.',
    ),
    link: t('Go to HMV Global Sourcing', 'Đến trang HMV Global Sourcing'),
  },
};

export const CATEGORY_IDS = CATEGORIES.map(category => category.id);

/** The group a product belongs to: its id. */
export const categoryOf = productId => CATEGORIES.find(category => category.products.includes(productId))?.id;

/** The product groups in `lang`, in catalogue order. */
export const productCategories = lang => resolve(CATEGORIES, lang);

/** The catalogue pages' own copy in `lang`. */
export const catalogueCopy = lang => resolve(CATALOGUE, lang);
