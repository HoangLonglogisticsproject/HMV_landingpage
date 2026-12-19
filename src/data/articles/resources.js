// Public downloads (public/resources/): a file served as it is, from the site's own origin, with no form, account or e-mail
// address: a download is not a qualified lead, so nothing is collected with it. A downloadable document is a reviewed one,
// approved by path and content in scripts/approved-assets.json (scripts/check-protected-assets.js admits this one path and
// no other). One entry: the checklist of the supplier quotation guide, a workbook with an English and a Vietnamese worksheet
// (the same file in both languages): eleven points to clarify, a column for each of two suppliers' answers and a
// clarification status per point. A checklist for the buyer, not a cost calculator or a supplier ranking.
const t = (en, vi) => ({ en, vi });

export const supplierQuotationChecklist = {
  href: '/resources/hmv-supplier-quotation-checklist.xlsx',
  fileName: 'hmv-supplier-quotation-checklist.xlsx',
  type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  eyebrow: t('HMV INSIGHTS / BUYER RESOURCES', 'HMV INSIGHTS / TÀI NGUYÊN CHO NGƯỜI MUA'),
  title: t('Agricultural Supplier Quotation Checklist', 'Checklist so sánh báo giá nhà cung cấp nông sản'),
  description: t(
    'Compare supplier quotations beyond price. Review specifications, commercial terms, quality requirements and supply reliability.',
    'Đánh giá báo giá không chỉ dựa trên đơn giá, mà còn dựa trên quy cách, chất lượng, điều khoản thương mại và khả năng cung ứng.',
  ),
  button: t('Download free checklist', 'Tải checklist miễn phí'),
  note: t('Free resource · No registration required', 'Tài nguyên miễn phí · Không cần đăng ký'),
};
