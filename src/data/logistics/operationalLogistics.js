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
      descVi: 'Hàng hóa được xếp chồng khoa học trên pallet gỗ xử lý nhiệt chuẩn ISPM 15 hoặc pallet nhựa chịu tải cao, bọc màng co PE nhiều lớp và dây đai cố định đa chiều chống xô lệch trong suốt hải trình biển.',
      descEn: 'Cargo is systematically stacked on ISPM 15 heat-treated or heavy-duty plastic pallets, wrapped with multi-layer PE shrink film, and secured with multi-axis strapping against shifting during ocean transit.',
      image: pack1,
      tagVi: 'BẢO VỆ ĐA TẦNG',
      tagEn: 'MULTI-LAYER SECURITY',
      badgeVi: 'Chuẩn ISPM 15 và màng co PE',
      badgeEn: 'ISPM 15 & PE Shrink Film',
    },
    {
      id: 'inspection',
      titleVi: 'Kiểm soát kích thước và soi chiếu an ninh',
      titleEn: 'Dimensional Inspection & Security Screening',
      descVi: 'Từng kiện hàng và thùng carton được kiểm tra kích thước chuẩn, cân tải trọng chính xác và chạy qua hệ thống soi chiếu an ninh sân bay/cảng biển trước khi dán tem niêm phong xuất khẩu.',
      descEn: 'Each carton and cargo unit undergoes precise dimensional checks, gross weight verification, and x-ray security screening prior to export security tamper-evident sealing.',
      image: pack2,
      tagVi: 'KIỂM SOÁT TỔNG THỂ',
      tagEn: 'ACCURATE VERIFICATION',
      badgeVi: 'Kiểm định và soi chiếu',
      badgeEn: 'Screening & Checkpoint',
    },
    {
      id: 'warehousing',
      titleVi: 'Kho đệm và đóng kiện carton cứng cáp',
      titleEn: 'Buffer Warehousing & Heavy-Duty Carton Bundling',
      descVi: 'Thùng carton 5-7 lớp chống thấm chịu lực nén cao, có góc nẹp bảo vệ mép thùng. Quy cách đóng kiện đồng nhất tạo khối pallet vững chắc, tối ưu hóa dung tích xếp dỡ trong container.',
      descEn: 'High-compression 5-to-7-ply moisture-resistant cartons with reinforced edge protectors. Uniform carton sizes support efficient, stable stacking inside shipping containers.',
      image: pack3,
      tagVi: 'LƯU KHO & ĐÓNG GÓI',
      tagEn: 'STORAGE & RIGID PACKING',
      badgeVi: 'Carton 5-7 lớp và nẹp góc',
      badgeEn: '5-7 Ply Cartons & Edge Protectors',
    },
    {
      id: 'labeling',
      titleVi: 'Đai buộc chịu lực và nhãn mác truy xuất nguồn gốc',
      titleEn: 'High-Tensile Strapping & Traceability Labeling',
      descVi: 'Dây đai composite chịu lực cao gia cố khối hàng cùng hệ thống nhãn mã vạch, mã QR truy xuất lô hàng, ngày đóng gói, cảng đến và hướng dẫn bảo quản rõ ràng.',
      descEn: 'High-tensile composite strapping reinforces pallet blocks, integrated with barcode/QR labels showing the batch, packing date, destination port and handling instructions.',
      image: pack4,
      tagVi: 'TRUY XUẤT RÕ RÀNG',
      tagEn: 'FULL TRACEABILITY',
      badgeVi: 'Mã vạch và tem cảng đích',
      badgeEn: 'Barcodes & Destination Tags',
    },
  ],

  transportStages: [
    {
      id: 'drum-handling',
      stageVi: 'Giai đoạn 1: Xếp dỡ cơ giới nội bộ',
      stageEn: 'Stage 1: Internal Mechanical Handling',
      titleVi: 'Vận hành xe nâng chuyên dụng và cố định hàng lỏng/trọng tải',
      titleEn: 'Specialized Forklift Operations & Liquid/Heavy Securement',
      descVi: 'Xe nâng di chuyển phuy và kiện pallet từ khu sơ chế hoặc kho ra khu xếp dỡ, có dây đai cố định cho khối hàng dễ lăn hoặc rung lắc.',
      descEn: 'Forklift handling moves drums and palletised units from processing or storage areas to loading bays, with tie-downs for unstable or cylindrical loads.',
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
