// The approved corporate fact register: the one place the company's legal identity, addresses and management contact are
// written. Footer, Contact page, About, metadata, Organization structured data and llms.txt read it (or, for the static
// llms.txt, are checked against it by a test). Owner-approved facts only: no titles, no named people, no sales channel.
//
// The management contact is a corporate-credibility detail. It is not the sales intake, not the default recipient of an
// inquiry and not a call to action: inquiries go through the website's forms into the CRM (docs/inbound/TRADE_DESK_DELIVERY.md).
// A dedicated commercial channel exists only when the owner configures NEXT_PUBLIC_HMV_SALES_EMAIL / _WHATSAPP / _ZALO_URL
// (src/next/inquiry-client.js); there is no default for them here.
import { baseUrl } from '@/data/hmv';

const t = (en, vi) => ({ en, vi });

export const companyFacts = {
  legalName: t('HMV GLOBAL CO., LTD', 'CÔNG TY TNHH HMV GLOBAL'),
  brand: 'HMV Global',
  taxId: '0319744412',
  website: baseUrl,
  operatingOffice: {
    address: t(
      '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street, Phu Nhuan Ward, Ho Chi Minh City, Vietnam',
      'Tầng 5, tòa nhà MDA, 240 Nguyễn Đình Chính, phường Phú Nhuận, TP.HCM, Việt Nam',
    ),
    // The footer's map points here, never at the registered address.
    mapQuery: '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street, Phu Nhuan Ward, Ho Chi Minh City, Vietnam',
    structured: { streetAddress: '5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street', addressLocality: 'Phu Nhuan Ward, Ho Chi Minh City', addressCountry: 'VN' },
  },
  registeredAddress: {
    address: t(
      '15A/17 Le Thanh Ton Street, Sai Gon Ward, Ho Chi Minh City, Vietnam',
      '15A/17 Lê Thánh Tôn, phường Sài Gòn, TP.HCM, Việt Nam',
    ),
    structured: { streetAddress: '15A/17 Le Thanh Ton Street', addressLocality: 'Sai Gon Ward, Ho Chi Minh City', addressCountry: 'VN' },
  },
  managementContact: { label: t('Management Contact', 'Liên hệ ban lãnh đạo'), email: 'minhho@hmv-global.com', phone: '+84 389 335 577' },
};

/** Labels of the corporate information block. */
export const corporateLabels = {
  title: t('Corporate Information', 'Thông tin doanh nghiệp'),
  taxId: t('Tax ID', 'Mã số thuế'),
  operatingOffice: t('Operating Office', 'Văn phòng giao dịch'),
  registeredAddress: t('Registered Address', 'Địa chỉ đăng ký'),
};

/** The phone number as a tel: link target (digits and a leading +). */
export const managementPhoneHref = `tel:${companyFacts.managementContact.phone.replaceAll(/[^\d+]/g, '')}`;
