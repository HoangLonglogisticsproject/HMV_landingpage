import container1 from '@/assets/container1.webp';
import container2 from '@/assets/container2.webp';
import move from '@/assets/move.webp';
import pack1 from '@/assets/pack1.webp';
import pack2 from '@/assets/pack2.webp';
import pack3 from '@/assets/pack3.webp';
import pack4 from '@/assets/pack4.webp';

export const operationalPhotos = {
  container1,
  container2,
  move,
  pack1,
  pack2,
  pack3,
  pack4,
};

export const packagingData = {
  standards: [
    {
      id: 'palletizing',
      titleVi: 'Tiêu chuẩn đóng pallet xuất khẩu (ISPM 15)',
      titleEn: 'Export Palletizing Standards (ISPM 15)',
      descVi: 'Khi lô hàng yêu cầu, hàng hóa được xếp trên pallet gỗ xử lý nhiệt chuẩn ISPM 15 hoặc pallet nhựa chịu tải, bọc màng co PE nhiều lớp và cố định bằng dây đai chống xô lệch trong hải trình.',
      descEn: 'Where the shipment specifies it, cargo is stacked on ISPM 15 heat-treated or heavy-duty plastic pallets, wrapped with multi-layer PE shrink film, and secured with strapping against shifting during ocean transit.',
      image: pack1,
      tagVi: 'BẢO VỆ ĐA TẦNG',
      tagEn: 'MULTI-LAYER SECURITY',
      badgeVi: 'Chuẩn ISPM 15 và màng co PE',
      badgeEn: 'ISPM 15 & PE Shrink Film',
    },
    {
      id: 'inspection',
      titleVi: 'Kiểm tra kích thước và trọng lượng',
      titleEn: 'Dimension & Weight Checks',
      descVi: 'Kích thước và trọng lượng cả bì của kiện hàng được kiểm tra khi lô hàng yêu cầu, trước khi niêm phong xuất khẩu.',
      descEn: 'Dimensions and gross weight of the cargo units are checked where the shipment requires it, before the export seal.',
      image: pack2,
      tagVi: 'KIỂM SOÁT TỔNG THỂ',
      tagEn: 'ACCURATE VERIFICATION',
      badgeVi: 'Kiểm tra trước niêm phong',
      badgeEn: 'Checks before sealing',
    },
    {
      id: 'warehousing',
      titleVi: 'Đóng kiện carton trước khi xếp hàng',
      titleEn: 'Carton Bundling Before Loading',
      descVi: 'Thùng carton chống ẩm có nẹp góc bảo vệ mép thùng, loại thùng được thống nhất theo sản phẩm và tuyến vận chuyển. Quy cách đóng kiện đồng nhất giúp xếp hàng ổn định trong container.',
      descEn: 'Moisture-resistant cartons with reinforced edge protectors, their grade agreed for the product and the route. Uniform carton sizes support efficient, stable stacking inside shipping containers.',
      image: pack3,
      tagVi: 'ĐÓNG KIỆN',
      tagEn: 'RIGID PACKING',
      badgeVi: 'Carton và nẹp góc',
      badgeEn: 'Cartons & Edge Protectors',
    },
    {
      id: 'labeling',
      titleVi: 'Đai buộc chịu lực và nhãn lô hàng',
      titleEn: 'High-Tensile Strapping & Batch Labels',
      descVi: 'Dây đai composite chịu lực gia cố khối hàng; nhãn mã vạch hoặc QR ghi lô hàng, ngày đóng gói, cảng đến và hướng dẫn bảo quản được dán khi người mua yêu cầu.',
      descEn: 'High-tensile composite strapping reinforces pallet blocks; barcode or QR labels showing the batch, packing date, destination port and handling instructions are applied where the buyer requires them.',
      image: pack4,
      tagVi: 'NHÃN LÔ HÀNG',
      tagEn: 'BATCH LABELS',
      badgeVi: 'Mã vạch và tem cảng đích',
      badgeEn: 'Barcodes & Destination Tags',
    },
  ],

  transportStages: [
    {
      id: 'drum-handling',
      stageVi: 'Giai đoạn 1: Xếp dỡ cơ giới nội bộ',
      stageEn: 'Stage 1: Internal Mechanical Handling',
      titleVi: 'Xếp dỡ bằng xe nâng và cố định hàng',
      titleEn: 'Forklift Handling & Load Securing',
      descVi: 'Tại cơ sở đóng hàng, xe nâng đưa kiện pallet và phuy ra khu xếp dỡ, có dây đai cố định cho khối hàng dễ lăn hoặc rung lắc.',
      descEn: 'At the loading facility, forklifts move palletised units and drums to the loading bay, with tie-downs for unstable or cylindrical loads.',
      image: move,
      statVi: 'Xe nâng',
      statEn: 'Forklift',
      statLabelVi: 'Kiểm tra thiết bị trước khi xếp hàng',
      statLabelEn: 'Equipment checked before loading',
    },
    {
      id: 'night-loading',
      stageVi: 'Giai đoạn 2: Đóng hàng vào container',
      stageEn: 'Stage 2: Container Loading',
      titleVi: 'Đóng hàng theo yêu cầu nhiệt độ',
      titleEn: 'Loading Planned Around Temperature',
      descVi: 'Với hàng tươi và hàng nhạy cảm nhiệt, có thể bố trí đóng hàng vào thời điểm mát trong ngày để hạn chế tác động nhiệt.',
      descEn: 'For fresh and temperature-sensitive goods, loading can be scheduled at cooler times of day to limit heat exposure.',
      image: container2,
      statVi: 'Thời điểm',
      statEn: 'Timing',
      statLabelVi: 'Lịch đóng hàng thống nhất theo lô',
      statLabelEn: 'Loading time agreed per shipment',
    },
    {
      id: 'container-dispatch',
      stageVi: 'Giai đoạn 3: Niêm phong chì và vận chuyển cảng biển',
      stageEn: 'Stage 3: Container Sealing & Port Delivery',
      titleVi: 'Niêm phong container và vận chuyển ra cảng',
      titleEn: 'Container Sealing and Port Delivery',
      descVi: 'Container sau khi đóng hàng được niêm phong và vận chuyển đến cảng xếp hàng bằng phương tiện bố trí theo từng lô.',
      descEn: 'Loaded containers are sealed and trucked to the port of loading by transport arranged for each shipment.',
      image: container1,
      statVi: 'Niêm phong',
      statEn: 'Seal',
      statLabelVi: 'Container được niêm phong trước khi xuất phát',
      statLabelEn: 'Container sealed before departure',
    },
  ],

  stats: [
    { valueVi: 'Pallet', valueEn: 'Pallet', labelVi: 'Đóng pallet và quấn màng khi có yêu cầu', labelEn: 'Palletised and wrapped where specified' },
    { valueVi: 'Quy cách', valueEn: 'Spec', labelVi: 'Đóng gói theo thỏa thuận với người mua', labelEn: 'Packing agreed with the buyer' },
    { valueVi: 'Hàng lạnh', valueEn: 'Reefer', labelVi: 'Nhiệt độ cài đặt theo từng lô', labelEn: 'Temperature settings agreed per shipment' },
    { valueVi: 'Container', valueEn: 'Container', labelVi: 'Thiết bị lựa chọn theo từng lô hàng', labelEn: 'Equipment selected according to the shipment' },
  ],
};
