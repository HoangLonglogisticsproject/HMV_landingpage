// The hypothetical comparison of the supplier quotation guide (data/articles/commercialIntelligenceArticles.js): two quotations for
// the same product specification, quantity, shipment period and destination port, in USD per tonne. Every figure is
// fictional: not an HMV quotation, a current commodity price or a forecast, and no description of any supplier. The cells are
// numbers (`null`: included in the quoted price) and the totals are computed, so the table and the sentences of both
// languages, which read their figures from `quotationFacts`, cannot disagree. No calculator and no ranking: a static example.
const t = (en, vi) => ({ en, vi });

export const quotationRows = [
  { id: 'price', label: t('Quoted unit price', 'Đơn giá chào'), a: 230, b: 255 },
  { id: 'freight', label: t('Ocean freight', 'Cước biển'), a: 22, b: null },
  { id: 'insurance', label: t('Buyer-arranged insurance', 'Bảo hiểm do người mua bố trí'), a: 1, b: 1 },
  { id: 'payment', label: t('Payment fees and financing', 'Phí thanh toán và chi phí vốn'), a: 4, b: 3 },
  {
    id: 'inspection',
    label: t('Assumed additional inspection and handling costs borne by the buyer', 'Chi phí kiểm định và xử lý bổ sung giả định do người mua chịu'),
    a: 5,
    b: 1,
  },
];

export const quotationCopy = {
  head: [t('Item (USD/tonne, hypothetical)', 'Khoản mục (USD/tấn, giả định)'), t('A — FOB', 'A — FOB'), t('B — CFR', 'B — CFR')],
  caption: t('Hypothetical comparison of two quotations, in USD per tonne', 'So sánh giả định giữa hai báo giá, tính bằng USD/tấn'),
  included: t('Included', 'Đã gồm'),
  total: t('Total illustrated costs', 'Tổng các khoản chi phí minh họa'),
  note: t(
    'All figures are fictional. They are not HMV quotations, current commodity prices or market forecasts. Taxes, post-port transport and unlisted costs are excluded: this is not a complete delivered-to-factory cost.',
    'Mọi số liệu đều là giả định: không phải báo giá của HMV, không phải giá hàng hóa hiện hành và không phải dự báo thị trường. Chưa gồm thuế, vận tải sau cảng và các khoản chi phí không được liệt kê: đây không phải chi phí hoàn chỉnh khi hàng về đến nhà máy.',
  ),
};

const sum = column => quotationRows.reduce((total, row) => total + (row[column] ?? 0), 0);
const cell = (id, column) => quotationRows.find(row => row.id === id)[column];

const totalA = sum('a');
const totalB = sum('b');

/**
 * The figures the guide's sentences quote, all derived from the rows. Three readings of the same table: as assumed (`totalA`, `totalB`);
 * A without its own assumed inspection and handling costs and B unchanged (`alternativeA`, `alternativeDifference`: B minus A); and each
 * offer without its own (`alternativeA` and `alternativeB`, `alternativeBothDifference`: B minus A).
 */
export const quotationFacts = {
  gap: cell('price', 'b') - cell('price', 'a'),
  totalA,
  totalB,
  difference: totalA - totalB,
  alternativeA: totalA - cell('inspection', 'a'),
  alternativeDifference: totalB - (totalA - cell('inspection', 'a')),
  inspectionA: cell('inspection', 'a'),
  inspectionB: cell('inspection', 'b'),
  alternativeB: totalB - cell('inspection', 'b'),
  alternativeBothDifference: totalB - cell('inspection', 'b') - (totalA - cell('inspection', 'a')),
};
