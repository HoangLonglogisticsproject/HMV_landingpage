// The HMV cassava dossier, written once for every dried cassava chips page: the HMV network figures, the results of one
// Intertek-analysed sample, its report line and the request for the detailed analysis. The EN/VI page (data/productPages.js)
// places these leaves in its content tree; the page-scoped pages (cassavaChina.js, cassavaKorea.js) read them resolved.
// Only text leaves are localized, `t(en, vi, zh, ko)`; figures, sample results and the report date are written once and
// formatted per language.
import { resolve } from '@/data/localized.js';

const LOCALES = { en: 'en-US', vi: 'vi-VN', zh: 'zh-CN', ko: 'ko-KR' };

/** A localized leaf: resolved to its text in the page language. */
const t = (en, vi, zh, ko) => lang => ({ en, vi, zh, ko })[lang];

/** A number written once, formatted per language (50000 → "50,000" / "50.000"), with a prefix and a unit. */
const quantity = (n, unit, prefix = '') => lang =>
  `${prefix}${n.toLocaleString(LOCALES[lang])}${typeof unit === 'function' ? unit(lang) : unit}`;

// Dried cassava chips facts from the HMV cassava dossier.
// The one quality reference: an Intertek Vietnam analysis of a submitted sample, shown by its laboratory and month. The
// report's identification numbers, the report itself and its images are never published: HMV Sales gives the detailed
// test analysis to interested buyers on request (`evidence.request`, the HMV Trade Desk).
const INTERTEK = { date: new Date(Date.UTC(2026, 9, 5)) };
export const reportDate = lang =>
  INTERTEK.date.toLocaleDateString({ en: 'en-GB', vi: 'vi-VN', zh: 'zh-CN', ko: 'ko-KR' }[lang], { month: 'long', year: 'numeric', timeZone: 'UTC' });
// The hero panel's reference line: the laboratory and the month, no report number.
export const REPORT_LABEL = lang => `Intertek ${{ en: 'Vietnam', vi: 'Việt Nam', zh: '越南', ko: '베트남' }[lang]} · ${reportDate(lang)}`;
const percent = n => quantity(n, '%');
const mgPerKg = (n, prefix) => quantity(n, ' mg/kg', prefix);
// The two results the hero quotes, shared with the full results table.
export const STARCH = [t('Starch', 'Tinh bột', '淀粉', '전분'), percent(71.1)];
export const MOISTURE = [t('Moisture', 'Độ ẩm', '水分', '수분'), percent(11.55)];
// HMV network figures and the full Intertek results: shared by the EN/VI page and the page-scoped pages.
// The network figures (volumes, a warehouse, named customers' regions) are withheld until each is evidenced (a contract,
// an operator's confirmation, the period measured): no volume is published. The pages show none while the list is empty.
export const CASSAVA_FIGURES = [];
export const CASSAVA_RESULTS = [
  STARCH,
  MOISTURE,
  [t('Raw fiber', 'Xơ thô', '粗纤维', '조섬유'), percent(2.99)],
  [t('Ash', 'Tro', '灰分', '회분'), percent(1.86)],
  [t('Sand & silica', 'Cát sạn (sand & silica)', '砂和二氧化硅（Sand & silica）', '모래 및 실리카 (Sand & silica)'), percent(0.45)],
  [t('Foreign matter', 'Tạp chất', '杂质', '이물질'), t('Not detected', 'Không phát hiện', '未检出', '불검출')],
  [t('Lead (Pb)', 'Chì (Pb)', '铅 (Pb)', '납 (Pb)'), mgPerKg(0.17)],
  [t('Cadmium (Cd)', 'Cadimi (Cd)', '镉 (Cd)', '카드뮴 (Cd)'), mgPerKg(0.28)],
  [t('Mercury (Hg)', 'Thủy ngân (Hg)', '汞 (Hg)', '수은 (Hg)'), mgPerKg(0.02, '<')],
];
export const CASSAVA_SOURCE = lang => t(
  `Source: Intertek Vietnam analysis of a submitted sample, ${reportDate(lang)}. The reported values apply to the analyzed sample.`,
  `Nguồn: Intertek Việt Nam phân tích một mẫu gửi kiểm, ${reportDate(lang)}. Các giá trị áp dụng cho mẫu được phân tích.`,
  `来源：Intertek 越南对一份送检样品的分析，${reportDate(lang)}。所列数值仅适用于该送检样品。`,
  `출처: Intertek 베트남의 제출 샘플 분석, ${reportDate(lang)}. 기재된 수치는 분석된 샘플에만 해당합니다.`,
)(lang);
// The request for the detailed test analysis, in place of any public report: the HMV Trade Desk with this product
// (source `cassava_quality_request`), nothing is sent to the visitor.
export const QUALITY_REQUEST = {
  label: t('Request Product Quality Information', 'Yêu cầu thông tin chất lượng sản phẩm', '索取产品质量检测资料', '제품 품질 자료 요청'),
  text: t(
    'HMV shares the detailed test analysis with interested buyers on request.',
    'HMV chia sẻ bản phân tích chi tiết với người mua quan tâm khi có yêu cầu.',
    '如需详细检测资料，HMV 可向有意向的采购方提供。',
    '자세한 시험 분석 자료는 관심 있는 구매사의 요청 시 HMV가 제공합니다.',
  ),
};
// The four results buyers compare first (starch, moisture, raw fiber, sand and silica), for the quality cards: the
// name without its English gloss, the English name beside it (the Intertek report is in English) and the value.
export const CASSAVA_HIGHLIGHTS = [0, 1, 2, 4].map(i => CASSAVA_RESULTS[i]).map(([name, value]) => ({
  label: lang => name(lang).split(/[（(]/)[0].trimEnd(),
  en: name('en'),
  value,
}));

// The cassava dossier in a page-scoped language ('zh', 'ko') for data/cassava/cassavaChina.js and data/cassava/cassavaKorea.js: the
// same figures, sample results and report as the EN/VI page.
export const cassavaDossier = lang => resolve({
  figures: CASSAVA_FIGURES,
  results: CASSAVA_RESULTS,
  highlights: CASSAVA_HIGHLIGHTS,
  report: REPORT_LABEL,
  reportDate,
  request: QUALITY_REQUEST,
  source: CASSAVA_SOURCE,
}, lang);
