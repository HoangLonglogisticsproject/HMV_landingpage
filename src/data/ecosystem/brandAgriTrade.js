// HMV Global AgriTrade (/ecosystem/agri-trade): the agricultural B2B supply partner, not a reseller of ready stock. The product
// catalogue is its own set of pages (/products, data/productCategories.js); the steps of an order are data/hmv.js `stages`.
// No farm, factory, certification, price or capacity is claimed; U.S. sourcing is in development and takes no request.
import { CTA, item, link, point, t } from './copy.js';

export const AGRI_TRADE = {
  id: 'agri-trade',
  statement: t('Vietnamese agricultural products and raw materials for B2B buyers', 'Nông sản và nguyên liệu nông nghiệp Việt Nam cho người mua B2B'),
  lead: t(
    'For importers, distributors and manufacturers who buy by specification. HMV Global AgriTrade organises the raw material, the processing partner, quality checks, export packing and trade documents behind each order, with one commercial contact from inquiry to delivery.',
    'Dành cho nhà nhập khẩu, nhà phân phối và nhà sản xuất mua hàng theo quy cách. HMV Global AgriTrade tổ chức nguồn nguyên liệu, đối tác chế biến, kiểm tra chất lượng, đóng gói xuất khẩu và chứng từ thương mại cho từng đơn hàng, với một đầu mối thương mại từ lúc hỏi hàng đến khi giao.',
  ),
  audience: {
    title: t('Who buys through HMV Global AgriTrade', 'Ai mua hàng qua HMV Global AgriTrade'),
    items: [
      point(t('Importers and distributors', 'Nhà nhập khẩu và phân phối'), t(
        'Fresh fruit, spices and dry goods bought against a written specification and a delivery calendar.',
        'Trái cây tươi, gia vị và hàng khô, mua theo quy cách bằng văn bản và lịch giao hàng.',
      )),
      point(t('Food manufacturers', 'Nhà sản xuất thực phẩm'), t(
        'Spices, cashew kernels and starch matched to a recipe, a process and the food-safety rules of the market.',
        'Gia vị, nhân điều và tinh bột phù hợp công thức, quy trình và quy định an toàn thực phẩm của thị trường.',
      )),
      point(t('Feed, starch and bioethanol plants', 'Nhà máy thức ăn chăn nuôi, tinh bột và bioethanol'), t(
        'Dried cassava chips in recurring volumes, with moisture, starch and sand agreed before shipment.',
        'Sắn lát khô theo sản lượng định kỳ, với độ ẩm, tinh bột và cát sạn được thống nhất trước khi giao.',
      )),
      point(t('Hospitality and retail businesses', 'Khách sạn, nhà hàng và chuỗi bán lẻ'), t(
        'Golden passion fruit in the pack, grade and quantity a kitchen or a shelf needs.',
        'Chanh dây vàng theo quy cách đóng gói, phân hạng và số lượng mà bếp hoặc quầy hàng cần.',
      )),
    ],
  },
  problems: {
    title: t('What we take off a buyer’s desk', 'Những việc chúng tôi gỡ cho người mua'),
    items: [
      point(t('The lot does not match the offer', 'Hàng về không đúng chào hàng'), t(
        'Specification, sampling point, test method and tolerance are agreed in writing before the order, so both sides judge the same lot by the same rule.',
        'Quy cách, điểm lấy mẫu, phương pháp thử và dung sai được thống nhất bằng văn bản trước khi đặt hàng, để hai bên đánh giá cùng một lô theo cùng một tiêu chuẩn.',
      )),
      point(t('Supply follows the season, demand does not', 'Nguồn hàng theo mùa, nhu cầu thì không'), t(
        'Volumes are planned by season and origin with growers and processing partners; each proposal says what can be supplied, and when.',
        'Sản lượng được hoạch định theo mùa vụ và vùng trồng cùng nhà vườn và đối tác chế biến; mỗi đề xuất nêu rõ có thể cung ứng gì, vào lúc nào.',
      )),
      point(t('Export papers are late or do not match the goods', 'Chứng từ xuất khẩu chậm hoặc không khớp hàng'), t(
        'Invoice, packing list, certificate of origin and plant-health documents follow the actual lot and are checked with you before shipment.',
        'Hóa đơn, phiếu đóng gói, C/O và chứng từ kiểm dịch bám theo lô hàng thực tế và được đối chiếu với bạn trước khi giao.',
      )),
      { ...point(t('Too many people between the farm and you', 'Quá nhiều đầu mối giữa vùng trồng và bạn'), t(
        'HMV is the single commercial contact and coordinates growers, processors and carriers for you.',
        'HMV là đầu mối thương mại duy nhất, thay bạn điều phối nhà vườn, đơn vị chế biến và vận chuyển.',
      )), link: link('/supply-chain', t('See how each step is coordinated', 'Xem cách từng bước được điều phối')) },
    ],
  },
  scope: {
    title: t('What HMV Global AgriTrade organises', 'HMV Global AgriTrade tổ chức những gì'),
    text: t('Each part of the work with who performs it. The parties to an order are named in its proposal.', 'Từng phần việc cùng đơn vị thực hiện. Các bên tham gia một đơn hàng được nêu trong đề xuất.'),
    items: [
      item('hmv', t('Raw-material sourcing', 'Tổ chức nguồn nguyên liệu'), t(
        'Vietnamese and Cambodian supply matched to your specification, origin, season and volume.',
        'Nguồn hàng Việt Nam và Campuchia phù hợp quy cách, xuất xứ, mùa vụ và sản lượng của bạn.',
      )),
      item('hmv', t('Quality and specification', 'Chất lượng và quy cách'), t(
        'Grades, sampling and testing agreed for each inquiry and tied to the actual lot; analyses are made by independent laboratories when you or the market require them.',
        'Phân hạng, lấy mẫu và kiểm nghiệm được thống nhất theo từng yêu cầu, gắn với lô hàng thực tế; phân tích do phòng thí nghiệm độc lập thực hiện khi bạn hoặc thị trường yêu cầu.',
      )),
      item('hmv', t('Trade and export documents', 'Chứng từ thương mại và xuất khẩu'), t(
        'Commercial documents prepared, and import requirements reviewed for each product and destination.',
        'Chứng từ thương mại được chuẩn bị, yêu cầu nhập khẩu được rà soát cho từng sản phẩm và thị trường đến.',
      )),
      item('hmv', t('U.S. agricultural sourcing for Vietnam', 'Nguồn nông sản Hoa Kỳ cho Việt Nam'), t(
        'Product groups under study: Non-GMO food-grade soybeans and corn, nuts and dried fruit for food manufacturers in Vietnam. No U.S. supply source is established, and HMV does not yet take U.S. sourcing requests through this website. Supply, import conditions, HS codes and duties must be verified before any transaction can be confirmed.',
        'Nhóm hàng đang nghiên cứu: đậu nành, ngô Non-GMO food-grade, hạt và trái cây sấy cho nhà máy thực phẩm tại Việt Nam. Chưa có nguồn cung Hoa Kỳ được xác lập, và HMV chưa tiếp nhận yêu cầu nguồn hàng Hoa Kỳ qua website này. Nguồn cung, điều kiện nhập khẩu, mã HS và thuế cần được xác minh trước khi có thể xác nhận giao dịch.',
      ), 'proposed'),
      item('ecosystem', t('Logistics coordination', 'Điều phối logistics'), t(
        'Container loading, transport and handovers arranged for each shipment, with independent carriers for sea and air legs.',
        'Đóng container, vận tải và bàn giao được bố trí theo từng lô hàng, với các hãng vận chuyển độc lập cho chặng biển và hàng không.',
      )),
      item('partner', t('Processing and export packing', 'Sơ chế và đóng gói xuất khẩu'), t(
        'Sorting, processing and packing at independent processing facilities, confirmed for each proposal.',
        'Phân loại, sơ chế và đóng gói tại cơ sở chế biến độc lập, xác nhận theo từng đề xuất.',
      )),
    ],
  },
  process: { title: t('From your brief to your market', 'Từ yêu cầu của bạn đến thị trường của bạn') },
  why: {
    title: t('Why buyers work with HMV', 'Vì sao nên hợp tác với HMV'),
    items: [
      { ...point(t('You can check before you order', 'Bạn kiểm tra được trước khi đặt hàng'), t(
        'For dried cassava chips, one independent sample analysis and supply footage are on the product page: read them before you ask for a price.',
        'Với sắn lát khô, một kết quả phân tích mẫu độc lập và hình ảnh nguồn hàng có sẵn trên trang sản phẩm: bạn xem trước khi hỏi giá.',
      )), link: link('/products/dried-cassava-chips#quality', t('Read the sample analysis', 'Xem kết quả phân tích mẫu')) },
      { ...point(t('Founders who know the field and the border', 'Đội ngũ sáng lập hiểu cả ruộng vườn lẫn cửa khẩu'), t(
        'The founding team’s experience covers agronomy, customs, international trade and logistics.',
        'Kinh nghiệm của đội ngũ sáng lập trải từ nông học, hải quan đến thương mại quốc tế và logistics.',
      )), link: link('/about', t('Meet the founding team', 'Gặp đội ngũ sáng lập')) },
      { ...point(t('Commercial talks in Chinese', 'Trao đổi thương mại bằng tiếng Trung'), t(
        'Our team negotiates directly in Mandarin Chinese, and dried cassava chips have their own buyer pages in Chinese and Korean.',
        'Đội ngũ của chúng tôi đàm phán trực tiếp bằng tiếng Trung; sắn lát khô có trang riêng cho người mua bằng tiếng Trung và tiếng Hàn.',
      )) },
    ],
  },
  closing: {
    title: t('Send your product brief', 'Gửi yêu cầu sản phẩm'),
    text: t(
      'The product, the volume and the destination are enough to start. HMV reviews the request before quoting.',
      'Chỉ cần sản phẩm, sản lượng và nơi đến để bắt đầu. HMV xem xét yêu cầu trước khi báo giá.',
    ),
  },
  cta: { ...CTA.agri, label: t('Request a quotation', 'Yêu cầu báo giá') },
};
