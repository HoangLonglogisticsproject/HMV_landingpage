// The Packaging and handling page (/packaging-logistics): how goods are packed, palletised and loaded, with HMV's own
// photographs. Packing, handling and equipment are described as arranged for each shipment: no guarantee, fleet, facility,
// figure, x-ray screening or fixed carton ply count is claimed (claim register).
import { resolve } from '@/data/localized.js';
import container1 from '@/assets/container1.webp';
import container2 from '@/assets/container2.webp';
import move from '@/assets/move.webp';
import pack1 from '@/assets/pack1.webp';
import pack2 from '@/assets/pack2.webp';
import pack3 from '@/assets/pack3.webp';
import pack4 from '@/assets/pack4.webp';

const t = (en, vi) => lang => ({ en, vi })[lang];

const COPY = {
  title: t('Export packaging and container loading', 'Đóng gói xuất khẩu và đóng hàng container'),
  lead: t(
    'How cargo is packed, palletised and loaded before it leaves, in photographs supplied by HMV Global. Facility names and ownership are not asserted.',
    'Hàng hóa được đóng gói, xếp pallet và đóng vào container như thế nào trước khi rời kho, qua ảnh do HMV Global cung cấp. Không mặc định tên hoặc quyền sở hữu cơ sở.',
  ),
  zoom: t('Zoom photo', 'Xem ảnh phóng to'),
  stats: [
    { value: t('Pallet', 'Pallet'), label: t('Palletised and wrapped where specified', 'Đóng pallet và quấn màng khi có yêu cầu') },
    { value: t('Specification', 'Quy cách'), label: t('Packing agreed with the buyer', 'Đóng gói theo thỏa thuận với người mua') },
    { value: t('Reefer', 'Hàng lạnh'), label: t('Temperature settings agreed per shipment', 'Nhiệt độ cài đặt theo từng lô') },
    { value: t('Container', 'Container'), label: t('Equipment selected according to the shipment', 'Thiết bị lựa chọn theo từng lô hàng') },
  ],
  standards: {
    title: t('Protective packaging, layer by layer', 'Quy chuẩn đóng gói bảo vệ đa tầng'),
    text: t(
      'Packaging specifications are selected according to product characteristics, transport conditions and agreed buyer requirements, with the aim of reducing handling and transit risks.',
      'Quy cách đóng gói được lựa chọn theo đặc điểm sản phẩm, điều kiện vận chuyển và yêu cầu đã thống nhất với người mua nhằm hạn chế rủi ro trong quá trình xếp dỡ và vận chuyển.',
    ),
    items: [
      {
        id: 'palletizing',
        image: pack1,
        title: t('Export palletizing to ISPM 15', 'Đóng pallet xuất khẩu theo ISPM 15'),
        text: t(
          'Where the shipment specifies it, cargo is stacked on ISPM 15 heat-treated or heavy-duty plastic pallets, wrapped with multi-layer PE shrink film, and secured with strapping against shifting during ocean transit.',
          'Khi lô hàng yêu cầu, hàng hóa được xếp trên pallet gỗ xử lý nhiệt chuẩn ISPM 15 hoặc pallet nhựa chịu tải, bọc màng co PE nhiều lớp và cố định bằng dây đai chống xô lệch trong hải trình.',
        ),
        badge: t('ISPM 15 and PE shrink film', 'Chuẩn ISPM 15 và màng co PE'),
      },
      {
        id: 'inspection',
        image: pack2,
        title: t('Dimension and weight checks', 'Kiểm tra kích thước và trọng lượng'),
        text: t(
          'Dimensions and gross weight of the cargo units are checked where the shipment requires it, before the export seal.',
          'Kích thước và trọng lượng cả bì của kiện hàng được kiểm tra khi lô hàng yêu cầu, trước khi niêm phong xuất khẩu.',
        ),
        badge: t('Checks before sealing', 'Kiểm tra trước niêm phong'),
      },
      {
        id: 'warehousing',
        image: pack3,
        title: t('Carton bundling before loading', 'Đóng kiện carton trước khi xếp hàng'),
        text: t(
          'Moisture-resistant cartons with reinforced edge protectors, their grade agreed for the product and the route. Uniform carton sizes support efficient, stable stacking inside shipping containers.',
          'Thùng carton chống ẩm có nẹp góc bảo vệ mép thùng, loại thùng được thống nhất theo sản phẩm và tuyến vận chuyển. Quy cách đóng kiện đồng nhất giúp xếp hàng ổn định trong container.',
        ),
        badge: t('Cartons and edge protectors', 'Carton và nẹp góc'),
      },
      {
        id: 'labeling',
        image: pack4,
        title: t('High-tensile strapping and batch labels', 'Đai buộc chịu lực và nhãn lô hàng'),
        text: t(
          'High-tensile composite strapping reinforces pallet blocks; barcode or QR labels showing the batch, packing date, destination port and handling instructions are applied where the buyer requires them.',
          'Dây đai composite chịu lực gia cố khối hàng; nhãn mã vạch hoặc QR ghi lô hàng, ngày đóng gói, cảng đến và hướng dẫn bảo quản được dán khi người mua yêu cầu.',
        ),
        badge: t('Barcodes and destination tags', 'Mã vạch và tem cảng đích'),
      },
    ],
  },
  stages: {
    title: t('From the warehouse to a sealed container', 'Quy trình xếp dỡ và vận chuyển container'),
    text: t(
      'A typical three-stage sequence from warehouse to container: forklift handling, loading planned around temperature, and container sealing.',
      'Trình tự ba bước thường gặp từ kho đến container: xếp dỡ bằng xe nâng, đóng hàng theo yêu cầu nhiệt độ và niêm phong container.',
    ),
    // `check`: what is settled at that stage.
    items: [
      {
        id: 'drum-handling',
        image: move,
        stage: t('Stage 1: Internal mechanical handling', 'Giai đoạn 1: Xếp dỡ cơ giới nội bộ'),
        title: t('Forklift handling and load securing', 'Xếp dỡ bằng xe nâng và cố định hàng'),
        text: t(
          'At the loading facility, forklifts move palletised units and drums to the loading bay, with tie-downs for unstable or cylindrical loads.',
          'Tại cơ sở đóng hàng, xe nâng đưa kiện pallet và phuy ra khu xếp dỡ, có dây đai cố định cho khối hàng dễ lăn hoặc rung lắc.',
        ),
        check: t('Equipment checked before loading', 'Kiểm tra thiết bị trước khi xếp hàng'),
      },
      {
        id: 'night-loading',
        image: container2,
        stage: t('Stage 2: Container loading', 'Giai đoạn 2: Đóng hàng vào container'),
        title: t('Loading planned around temperature', 'Đóng hàng theo yêu cầu nhiệt độ'),
        text: t(
          'For fresh and temperature-sensitive goods, loading can be scheduled at cooler times of day to limit heat exposure.',
          'Với hàng tươi và hàng nhạy cảm nhiệt, có thể bố trí đóng hàng vào thời điểm mát trong ngày để hạn chế tác động nhiệt.',
        ),
        check: t('Loading time agreed per shipment', 'Lịch đóng hàng thống nhất theo lô'),
      },
      {
        id: 'container-dispatch',
        image: container1,
        stage: t('Stage 3: Container sealing and port delivery', 'Giai đoạn 3: Niêm phong chì và vận chuyển cảng biển'),
        title: t('Container sealing and trucking to port', 'Niêm phong container và vận chuyển ra cảng'),
        text: t(
          'Loaded containers are sealed and trucked to the port of loading by transport arranged for each shipment.',
          'Container sau khi đóng hàng được niêm phong và vận chuyển đến cảng xếp hàng bằng phương tiện bố trí theo từng lô.',
        ),
        check: t('Container sealed before departure', 'Container được niêm phong trước khi xuất phát'),
      },
    ],
    agreedTitle: t('Agreed for every shipment', 'Thống nhất cho từng lô hàng'),
    agreed: [
      t('Piece counts and a loading checklist agreed for the shipment', 'Kiểm đếm và danh mục kiểm tra đóng hàng thống nhất cho lô hàng'),
      t('Container condition and temperature settings checked as agreed', 'Tình trạng container và nhiệt độ cài đặt được kiểm tra theo thỏa thuận'),
      t('Fragile-cargo marks as agreed; loading photos on request', 'Ký hiệu hàng dễ vỡ theo thỏa thuận; ảnh đóng hàng khi có yêu cầu'),
    ],
  },
  protection: {
    title: t('Protecting the product on its way to market', 'Bảo vệ giá trị sản phẩm trên đường đến thị trường'),
    text: t(
      'At HMV Global, packaging and logistics are part of the trade itself. Packing, loading and documents are planned to protect product condition and traceability; delivery terms, inspection and responsibilities are agreed in each contract.',
      'Tại HMV Global, quy cách đóng gói và logistics là một phần của giao dịch. Đóng gói, đóng hàng và chứng từ được hoạch định để bảo vệ chất lượng và khả năng truy xuất; điều kiện giao hàng, kiểm định và trách nhiệm được thống nhất trong từng hợp đồng.',
    ),
    items: [
      {
        id: 'temperature',
        title: t('Temperature recording', 'Ghi nhận nhiệt độ'),
        text: t(
          'Temperature recorders can be specified for refrigerated shipments where the product or buyer requires them.',
          'Thiết bị ghi nhiệt độ có thể được chỉ định cho lô hàng lạnh khi sản phẩm hoặc người mua yêu cầu.',
        ),
      },
      {
        id: 'trucking',
        title: t('Container trucking to port', 'Vận tải container ra cảng'),
        text: t(
          'Container trucking from the loading point to the port is arranged for each shipment.',
          'Vận tải container từ điểm đóng hàng đến cảng được bố trí theo từng lô hàng.',
        ),
      },
      {
        id: 'formats',
        title: t('Packing formats on request', 'Đóng gói theo yêu cầu'),
        text: t(
          'Buyer-specified formats: cartons, vacuum packs, insulated cartons, or 200L drums.',
          'Quy cách theo yêu cầu của người mua: thùng carton, túi hút chân không, thùng xốp hoặc phuy 200L.',
        ),
      },
    ],
  },
  closing: {
    title: t('Need packing to your own specification?', 'Bạn cần đóng gói theo quy cách riêng?'),
    text: t(
      'Tell us the product, the quantity and how it will travel. Packing and transport are planned together.',
      'Hãy cho biết sản phẩm, số lượng và phương thức vận chuyển. Đóng gói và vận tải được lên kế hoạch cùng nhau.',
    ),
    quote: t('Request a freight and packing quote', 'Yêu cầu báo giá đóng gói, vận chuyển'),
    supplyChain: t('See the supply chain capability', 'Xem năng lực chuỗi cung ứng'),
  },
};

/** The page's copy in `lang`. */
export const packagingCopy = lang => resolve(COPY, lang);
