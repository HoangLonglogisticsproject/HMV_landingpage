// HMV Insights (formerly EcoNews; the URLs /insights and /vi/insights are unchanged): the section's display name (its page,
// the breadcrumbs, the footer), the page's opening line, and the three editorial pillars a bundled article belongs to (`pillar` in data/articles/articles.js). CMS articles have no pillar; their category is shown instead.
const t = (en, vi) => ({ en, vi });

export const insightsName = t('HMV Insights', 'Góc nhìn HMV');
export const insightsLead = t(
  'Logistics, commercial and agricultural guides for importers, exporters and industrial buyers trading with Vietnam.',
  'Kiến thức logistics, thương mại và nông sản cho doanh nghiệp xuất nhập khẩu và người mua công nghiệp giao thương với Việt Nam.',
);

/** An article list state newest first (by publication date; articles of the same date keep their order, and a CMS article
 * without a publication date, `date.iso` undefined, comes last). */
export const newestFirst = state => (state.status === 'ready' ? { ...state, items: [...state.items].sort((a, b) => (b.date.iso ?? '').localeCompare(a.date.iso ?? '')) } : state);

/** The newest article of each pillar, then the newest others, up to `count`: the home page shows the range, not one topic. */
export const acrossPillars = (state, count) => {
  if (state.status !== 'ready') return state;
  const { items } = newestFirst(state);
  const first = items.filter((item, i) => item.pillar && items.findIndex(other => other.pillar === item.pillar) === i);
  return { ...state, items: [...first, ...items.filter(item => !first.includes(item))].slice(0, count) };
};

/** The pillars in the order of the Insights legend: label and one-line description. */
export const insightsPillars = {
  logistics: {
    label: t('Logistics Intelligence', 'Kiến thức Logistics'),
    text: t('Practical guides on ports, customs documents and shipment costs.', 'Hướng dẫn thực tế về cảng, chứng từ hải quan và chi phí giao nhận.'),
  },
  commercial: {
    label: t('Commercial Intelligence', 'Kiến thức thương mại'),
    text: t('Procurement, quotations, negotiation and supply agreements.', 'Thu mua, báo giá, đàm phán và hợp đồng cung ứng.'),
  },
  agricultural: {
    label: t('Agricultural Intelligence', 'Kiến thức nông sản'),
    text: t('Market data, supply, seasons and product quality.', 'Dữ liệu thị trường, nguồn cung, mùa vụ và chất lượng sản phẩm.'),
  },
};
