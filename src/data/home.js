// The homepage's own copy: the parent brand HMV Global, an ecosystem for international B2B trade. It carries the parent's
// intent only: the products are HMV Global AgriTrade's pages, the services each brand's. The brands, the shared capability and the
// corridors come from data/ecosystem. No figure, client, market share or service hours: none is backed by evidence. No slogan:
// the parent brand has no confirmed one, so the headings say what is there.
import { resolve } from './localized.js';

const t = (en, vi) => lang => ({ en, vi })[lang];
const point = (title, text) => ({ title, text });

const HOME = {
  hero: {
    statement: t('An international B2B trade ecosystem', 'Hệ sinh thái thương\u00a0mại B2B quốc\u00a0tế'), // no line ends inside a word pair
    lead: t(
      'HMV Global brings agricultural supply, international logistics, global sourcing and cargo partnerships together, each run by a specialised brand.',
      'HMV Global kết nối nguồn cung nông sản, logistics quốc tế, tìm nguồn toàn cầu và hợp tác cargo, mỗi mảng do một thương hiệu chuyên môn phụ trách.',
    ),
    brands: t('Explore our brands', 'Khám phá các thương hiệu'),
    about: t('About HMV Global', 'Về HMV Global'),
    // For a visitor who only has a shipment to move: straight to the request (data/logistics/freight.js).
    quote: t('Request a freight quote', 'Yêu cầu báo giá vận chuyển'),
    // For somebody with a parcel of their own, all year, once the page of parcels both ways is open.
    parcels: t('Send a personal parcel, either way', 'Gửi hàng cá nhân hai chiều'),
    photoAlt: t('Container ship under way on a blue sea, seen from above', 'Tàu container đang chạy trên biển xanh, nhìn từ trên cao'),
  },
  ecosystem: {
    title: t('One ecosystem behind every trade', 'Một hệ sinh thái phía sau mỗi giao dịch'),
    text: t(
      'International trade breaks down where one company stops and the next begins. HMV Global keeps the trade, the supply and the supply chain in one ecosystem, so a business can start with one brand and call on the others without starting again.',
      'Thương mại quốc tế thường gián đoạn ở chỗ một công ty dừng lại và công ty khác bắt đầu. HMV Global giữ giao dịch, nguồn cung và chuỗi cung ứng trong cùng một hệ sinh thái, để doanh nghiệp bắt đầu với một thương hiệu và dùng tiếp các thương hiệu khác mà không phải làm lại từ đầu.',
    ),
    points: [
      point(t('Trade', 'Thương mại'), t(
        'Agricultural products and other B2B goods, agreed on written specifications and terms.',
        'Nông sản và các mặt hàng B2B khác, thống nhất theo quy cách và điều kiện bằng văn bản.',
      )),
      point(t('Supply', 'Nguồn cung'), t(
        'Growers, processors and manufacturers found, compared and coordinated for each requirement.',
        'Nhà vườn, cơ sở chế biến và nhà sản xuất được tìm kiếm, so sánh và điều phối theo từng yêu cầu.',
      )),
      point(t('Supply chain', 'Chuỗi cung ứng'), t(
        'Documents, customs and transport planned together with the sale, not after it.',
        'Chứng từ, hải quan và vận tải được tính cùng lúc với giao dịch, không phải sau đó.',
      )),
    ],
    link: t('Discover our ecosystems', 'Tìm hiểu hệ sinh thái HMV'),
  },
  services: {
    title: t('Four specialised brands', 'Bốn thương hiệu chuyên môn'),
    text: t('Each brand answers one kind of business need, with its own services and its own way to start.', 'Mỗi thương hiệu giải quyết một nhóm nhu cầu kinh doanh, với dịch vụ và cách bắt đầu riêng.'),
    // The capability the four share, for a visitor who only has a shipment to move (the chooser of /logistics).
    freight: t('A shipment to move? The U.S. is HMV’s strongest lane.', 'Bạn có hàng cần vận chuyển? Hoa Kỳ là tuyến mạnh nhất của HMV.'),
    freightLink: t('Choose your lane', 'Chọn tuyến của bạn'),
  },
  process: {
    title: t('How HMV connects trade', 'HMV kết nối giao dịch như thế nào'),
    text: t('From the source of the goods to the handover, in the order an order runs.', 'Từ nguồn hàng đến khi bàn giao, theo đúng trình tự của một đơn hàng.'),
    // `icon`: the step's pictogram (views/home/HomeView.jsx).
    steps: [
      { icon: 'source', ...point(t('Source', 'Nguồn cung'), t('Origin, season and raw material matched to the need.', 'Xuất xứ, mùa vụ và nguyên liệu phù hợp nhu cầu.')) },
      { icon: 'suppliers', ...point(t('Suppliers', 'Nhà cung cấp'), t('Offers compared on one basis, terms put in writing.', 'So sánh chào hàng trên cùng cơ sở, điều kiện ghi rõ.')) },
      { icon: 'production', ...point(t('Production', 'Phối hợp sản xuất'), t('Processing, quality checks and packing coordinated with partners.', 'Chế biến, kiểm tra chất lượng và đóng gói cùng đối tác.')) },
      { icon: 'trade', ...point(t('Trade', 'Thương mại'), t('Contract, payment terms and documents agreed by both sides.', 'Hợp đồng, thanh toán và chứng từ được hai bên thống nhất.')) },
      { icon: 'delivery', ...point(t('Delivery', 'Giao nhận'), t('Customs preparation, transport and handover followed through.', 'Chuẩn bị hải quan, vận tải và bàn giao được theo sát.')) },
    ],
    card: {
      title: t('One supply chain capability behind all four brands', 'Một năng lực chuỗi cung\u00a0ứng cho bốn thương\u00a0hiệu'),
      link: t('See the shared capability', 'Xem năng lực dùng chung'),
      photoAlt: t('Blue shipping container on a truck in a yard', 'Container màu xanh trên xe tải tại bãi hàng'),
    },
  },
  network: {
    title: t('Global network', 'Mạng lưới toàn cầu'),
    text: t(
      'HMV organises its trade along three corridors. Sourcing goods from the U.S. is still in development; this does not affect freight.',
      'HMV tổ chức hoạt động thương mại theo ba hành lang. Mảng tìm nguồn hàng từ Hoa Kỳ còn đang phát triển; dịch vụ vận chuyển không thuộc giới hạn này.',
    ),
    link: t('See the trade corridors', 'Xem các hành lang thương mại'),
    // The page-scoped procurement pages for dried cassava chips (i18n/routes.js PAGE_LOCALES).
    languages: t('Dried cassava chips in other languages:', 'Sắn lát khô bằng ngôn ngữ khác:'),
  },
  insights: {
    title: t('Insights and activities', 'Góc nhìn và hoạt động'),
    text: t('Practical guides on trade, logistics and agricultural products, and what our team sees in the field.', 'Hướng dẫn thực tế về thương mại, logistics, nông sản và những gì đội ngũ HMV ghi nhận tại thực địa.'),
    all: t('All insights', 'Xem tất cả bài viết'),
    activities: t('Our activities', 'Hoạt động của HMV'),
  },
  partnership: {
    title: t('Work with HMV Global', 'Hợp tác với HMV Global'),
    text: t(
      'Whether you buy, supply, move or fulfil goods, tell us what you are working on. The HMV brand that handles it will answer.',
      'Dù bạn mua hàng, cung ứng, vận chuyển hay vận hành fulfillment, hãy cho chúng tôi biết kế hoạch của bạn. Thương hiệu HMV phụ trách sẽ phản hồi.',
    ),
    contact: t('Contact our team', 'Liên hệ đội ngũ HMV'),
    model: t('How partners take part', 'Cách đối tác tham gia'),
  },
};

export const homeCopy = lang => resolve(HOME, lang);
