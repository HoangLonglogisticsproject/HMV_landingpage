// The small building blocks of the ecosystem copy (brand*.js, ecosystem.js). A localized leaf is a function of the
// language, resolved by data/localized.js.
export const t = (en, vi) => lang => ({ en, vi })[lang];

/** A titled text: a customer group, a problem and what the brand does about it, a step, a reason. */
export const point = (title, text) => ({ title, text });

/**
 * A scope item with who performs it (`delivery`):
 * - 'hmv': HMV Global itself manages or performs it;
 * - 'ecosystem': arranged through the HMV ecosystem, which can involve more than one legal entity. The copy never names an
 *   entity, never states how entities are related, never presents them as one company and claims no facility, vehicle or
 *   operating capacity; it tells the contracting party, the invoicing party and the operating service provider apart
 *   (labels.ecosystemNote). A step whose performing entity is not established stays at this level, never 'hmv';
 * - 'partner': an independent third party (a carrier, a destination agent, a processor, a laboratory), never HMV's own.
 * `status: 'proposed'`: in development, shown as such.
 */
export const item = (delivery, title, text, status) => ({ delivery, title, text, ...(status && { status }) });

export const link = (to, label) => ({ to, label });

// The calls to action by need, each to the intake that takes it: the Trade Desk's catalogue path, its sourcing path (a
// product outside the catalogue), the logistics inquiry and the Commerce Network's own assessment request.
export const CTA = {
  agri: { desk: true, label: t('Request agricultural supply', 'Gửi yêu cầu nguồn nông sản'), source: 'agri' },
  border: { to: '/logistics/vietnam-cambodia-consolidation#route-assessment', label: t('Request a route assessment', 'Yêu cầu đánh giá tuyến'), source: 'border' },
  sourcing: { desk: true, mode: 'sourcing', label: t('Send a sourcing request', 'Gửi yêu cầu tìm nguồn hàng'), source: 'sourcing' },
  commerce: { to: '/ecosystem/commerce-network#request', label: t('Discuss a partnership', 'Trao đổi hợp tác'), source: 'commerce' },
  logistics: { to: '/contact?service=logistics', label: t('Send a logistics inquiry', 'Gửi yêu cầu logistics'), source: 'logistics' },
};

// Scope items more than one page shows.
export const CUSTOMS = item('ecosystem', t('Customs formalities', 'Thủ tục hải quan'), t(
  'The file for declaration and clearance is prepared before the goods move; the declarations are lodged by the party licensed to do so.',
  'Hồ sơ khai báo và thông quan được chuẩn bị trước khi hàng đi; việc khai báo do đơn vị có chức năng thực hiện.',
));
export const REQUIREMENTS = item('hmv', t('HS code & import requirements', 'Mã HS & yêu cầu nhập khẩu'), t(
  'The HS code, import policy, quarantine and certificate-of-origin requirements of a product reviewed before it is quoted.',
  'Rà soát mã HS, chính sách mặt hàng, kiểm dịch và yêu cầu C/O của sản phẩm trước khi báo giá.',
));
export const WAREHOUSE_ROAD = item('ecosystem', t('Warehousing & road transport', 'Kho bãi & vận tải đường bộ'), t(
  'Warehousing, cargo handling and road transport, arranged for each shipment.',
  'Kho bãi, xếp dỡ và vận tải đường bộ, bố trí theo từng lô hàng.',
));
export const DESTINATION_AGENTS = item('partner', t('Destination agents', 'Đại lý tại điểm đến'), t(
  'Clearance and delivery in a foreign destination by a local agent where the route requires one.',
  'Thông quan và giao hàng tại nước đến do đại lý địa phương thực hiện khi tuyến cần.',
));
