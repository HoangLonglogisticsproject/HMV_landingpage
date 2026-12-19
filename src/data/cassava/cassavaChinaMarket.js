// China's dried cassava chips imports, the one place the market figures are written: the three Market Intelligence
// articles (data/articles/articles.js, data/cassava/cassavaChinaGuides.js), their share chart (features/cassava/MarketShares) and
// the compact market module of the cassava pages (data/productPages.js, data/cassava/cassavaChina.js) all read them from here.
//
// Scope: HS 07141020, dried cassava chips ("Sắn lát" in the source), by quantity. The category does not distinguish peel
// status or drying method, so these are national trade statistics, neither statistics of HMV's unpeeled, sun-dried
// product nor HMV's own market share. Not mixed with cassava starch (HS 110814) or the broader cassava totals, which the
// same bulletin reports apart. January–September 2026 is the latest comparable series found at publication: a newer
// period replaces every figure here at once, with its own `period` and `published` dates.
//
// Verified against the printed table of the source, p. 27 ("Sắn lát (HS 07141020)"); shares rounded as printed, so
// they need not sum to 100. Metric tonnes.
// The slugs of the EN/VI update (data/articles/articles.js), which the module's links and the routes' availability check use.
export const MARKET_ARTICLE = { en: 'china-cassava-chip-imports-2026', vi: 'thi-truong-san-lat-trung-quoc-2026' };

export const chinaChipImports = {
  hs: '07141020',
  period: { from: '2026-01', to: '2026-09', compared: '2025-01/2025-09' },
  published: '2026-11-11',
  total: { tonnes: 2130506, yoy: -57.3 },
  // `share`: [January–September 2025, January–September 2026] in per cent of China's dried cassava chips import volume.
  origins: [
    { id: 'vietnam', tonnes: 924460, share: [17.8, 43.39], yoy: 4.1 },
    { id: 'thailand', tonnes: 860506, share: [80.42, 40.39], yoy: -78.6 },
    { id: 'cambodia', tonnes: 330039, share: [1.41, 15.49], yoy: 370.1 },
  ],
  sources: {
    moit: {
      url: 'https://moit.gov.vn/upload/2005517/fck/files/B___n_tin_Th____tr_____ng_NLTS_s____ra_ng__y_11_11_2026_67bd0.pdf',
      date: '2026-11-11',
    },
    un: {
      url: 'https://cambodia.un.org/sites/default/files/2026-04/Socio-economic%20Impact%20Assessment%20of%20Cambodia%E2%80%93Thailand%20Border%20Conflict%20-%20edited%20-%20reviewed%20-%20formatted.pdf',
      // The month only: the report states no day.
      date: '2026-04',
    },
    tdri: { url: 'https://tdri.or.th/en/2026/08/protecting-thailands-cassava-edge/', date: '2026-08-18' },
  },
};

const LOCALES = { en: 'en-US', vi: 'vi-VN', 'zh-CN': 'zh-CN' };
const FRACTION = { minimumFractionDigits: 2, maximumFractionDigits: 2 };

/** The figures as text in `lang` ('en', 'vi', 'zh-CN'): 924460 → "924,460" / "924.460", 43.39 → "43.39%" / "43,39%". */
export const formatMarket = lang => ({
  tonnes: n => n.toLocaleString(LOCALES[lang]),
  share: n => `${n.toLocaleString(LOCALES[lang], FRACTION)}%`,
  change: n => `${n > 0 ? '+' : '-'}${Math.abs(n).toLocaleString(LOCALES[lang], { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`,
});

/** Every percentage the market figures are written as in `lang`, without a sign: what the claims tests allow beside them. */
export function marketPercents(lang) {
  const fmt = formatMarket(lang);
  const { origins, total } = chinaChipImports;
  return new Set([
    ...origins.flatMap(o => [...o.share.map(fmt.share), fmt.change(o.yoy).slice(1)]),
    fmt.change(total.yoy).slice(1),
  ]);
}

// The compact market module of the cassava pages (views/products/cassava/Market MarketFigures): the two headline
// figures and the period beside their source, the link to the full analysis and the Trade Desk call to action. Its
// figures come from `chinaChipImports`; `href` is the language's own article (data/articles/articles.js, data/cassava/cassavaChinaGuides.js).
const MODULE = {
  en: {
    title: 'New Opportunities in Dried Cassava Chips Sourcing',
    eyebrow: '2026 DRIED CASSAVA CHIPS MARKET INSIGHT',
    heading: 'Expand Your Industrial Sourcing Options',
    text: 'Vietnam accounted for 43.39% of China’s dried cassava chips import volume in January–September 2026. HMV connects regional sourcing with consolidation and logistics coordination to discuss procurement arrangements tailored to each buyer.',
    labels: ['Vietnam’s share of China’s imports', 'China’s imports from Vietnam', 'Reporting period'],
    period: 'Jan–Sep 2026',
    unit: ' MT',
    source: 'Source: Chinese Customs, as compiled by Vietnam’s Ministry of Industry and Trade, 11 November 2026, pp. 26–27. Dried cassava chips only (HS 07141020), national trade statistics, not HMV figures.',
    sourceLink: 'View the source bulletin',
    link: { label: 'Read the Market Analysis', href: `/blog/${MARKET_ARTICLE.en}` },
    cta: 'Discuss Your Dried Cassava Chips Requirements',
  },
  vi: {
    title: 'Cơ hội mới trong chuỗi cung ứng sắn lát khô',
    eyebrow: 'THỊ TRƯỜNG SẮN LÁT KHÔ 2026',
    heading: 'Thêm lựa chọn nguồn cung cho nhà mua hàng công nghiệp',
    text: 'Trong 9 tháng đầu năm 2026, Việt Nam chiếm 43,39% lượng sắn lát khô nhập khẩu của Trung Quốc. HMV kết nối mạng lưới nguồn hàng với năng lực gom hàng và điều phối logistics để trao đổi các phương án thu mua theo nhu cầu của doanh nghiệp.',
    labels: ['Thị phần Việt Nam', 'Lượng Trung Quốc nhập từ Việt Nam', 'Kỳ thống kê'],
    period: '9T/2026',
    unit: ' tấn',
    source: 'Nguồn: Hải quan Trung Quốc, tổng hợp bởi Bộ Công Thương Việt Nam, bản tin 11/11/2026, trang 26–27. Chỉ tính sắn lát khô (HS 07141020), số liệu thương mại quốc gia, không phải số liệu của HMV.',
    sourceLink: 'Xem bản tin nguồn',
    link: { label: 'Xem phân tích thị trường', href: `/vi/tin-tuc/${MARKET_ARTICLE.vi}` },
    cta: 'Trao đổi nhu cầu thu mua sắn lát khô',
  },
  'zh-CN': {
    title: '木薯干片供应格局变化与采购新机遇',
    eyebrow: '2026年木薯干片市场观察',
    heading: '为工业采购增加货源选择',
    text: '2026年前三季度，越南占中国木薯干片进口量的43.39%。HMV 结合区域货源组织、集货和物流协调，与采购企业沟通符合其需求的采购及交付方案。',
    labels: ['越南进口来源份额', '中国自越南进口量', '统计期间'],
    period: '2026年前三季度',
    unit: '吨',
    source: '数据来源：中国海关，越南工贸部2026年11月11日市场简报整理，第26—27页。仅统计木薯干片（HS 07141020），为国家层面贸易统计，并非 HMV 数据。',
    sourceLink: '查看来源简报',
    link: { label: '查看市场分析', href: '/zh-cn/cassava-chips/china-import-market-2026' },
    cta: '提交木薯干片采购需求',
  },
};

/** The market module of the cassava page in `lang` ('en', 'vi', 'zh-CN'). */
export function marketModule(lang) {
  const { labels, period, unit, source, sourceLink, ...copy } = MODULE[lang];
  const fmt = formatMarket(lang);
  const [vietnam] = chinaChipImports.origins;
  return {
    ...copy,
    stats: [
      [fmt.share(vietnam.share[1]), labels[0]],
      [`${fmt.tonnes(vietnam.tonnes)}${unit}`, labels[1]],
      [period, labels[2]],
    ],
    source: { text: source, link: sourceLink, href: chinaChipImports.sources.moit.url },
    tradeDeskSource: 'cassava_market_insights',
  };
}

// The chart's text, by language. `note` names the source, the period and the product scope beside the numbers.
export const chinaChipImportsCopy = {
  en: {
    caption: 'Share of China’s dried cassava chips import volume by origin, January–September 2026 and 2025',
    head: ['Origin', 'Share Jan–Sep 2025', 'Share Jan–Sep 2026', 'Volume Jan–Sep 2026 (MT), change YoY'],
    change: value => `${value} YoY`,
    names: { vietnam: 'Vietnam', thailand: 'Thailand', cambodia: 'Cambodia' },
    total: 'China total',
    note: 'Source: Chinese Customs, as compiled by Vietnam’s Ministry of Industry and Trade, market bulletin of 11 November 2026, pp. 26–27. Dried cassava chips only (HS 07141020), by quantity; the table shows selected origins, so shares do not add up to 100%. National trade statistics, not HMV figures.',
  },
  vi: {
    caption: 'Thị phần theo lượng nhập khẩu sắn lát khô của Trung Quốc theo nguồn cung, 9 tháng đầu năm 2026 và 2025',
    head: ['Nguồn cung', 'Thị phần 9T/2025', 'Thị phần 9T/2026', 'Lượng 9T/2026 (tấn), thay đổi so với cùng kỳ'],
    change: value => `${value} so với cùng kỳ`,
    names: { vietnam: 'Việt Nam', thailand: 'Thái Lan', cambodia: 'Campuchia' },
    total: 'Toàn thị trường',
    note: 'Nguồn: Hải quan Trung Quốc, tổng hợp bởi Bộ Công Thương Việt Nam, Bản tin thị trường nông, lâm, thủy sản ngày 11/11/2026, trang 26–27. Chỉ tính sắn lát khô (HS 07141020), theo lượng; bảng chỉ nêu một số nguồn cung nên tổng thị phần không bằng 100%. Đây là số liệu thương mại quốc gia, không phải số liệu của HMV.',
  },
  'zh-CN': {
    caption: '2026年与2025年1—9月中国木薯干片进口量的来源份额',
    head: ['进口来源', '2025年1—9月份额', '2026年1—9月份额', '2026年1—9月进口量（吨）及同比'],
    change: value => `同比 ${value}`,
    names: { vietnam: '越南', thailand: '泰国', cambodia: '柬埔寨' },
    total: '中国进口总量',
    note: '数据来源：中国海关，越南工贸部2026年11月11日农林水产品市场简报整理，第26—27页。仅统计木薯干片（HS 07141020），按进口量计；表中仅列出部分来源国，份额之和不等于100%。为国家层面贸易统计，并非 HMV 数据。',
  },
};
