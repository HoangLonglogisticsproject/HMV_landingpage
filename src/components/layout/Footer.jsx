import { BrandLogo } from '@/components/common/BrandLogo';
import { Link } from '@/lib/navigation';
import { ArrowUpRight, Building2, MapPin } from 'lucide-react';
import { copy } from '@/data/hmv';
import { companyFacts, corporateLabels, managementPhoneHref } from '@/data/company/companyFacts';
import { regulationCopy } from '@/data/regulations';
import { insightsName } from '@/data/articles/insights';
// The map shows the operating office, never the registered address.
const mapSrc =
  'https://www.google.com/maps?q=' +
  encodeURIComponent(companyFacts.operatingOffice.mapQuery) +
  '&z=15&output=embed';
export function Footer({ lang }) {
  const t = copy[lang];
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;
  // The business lines (data/ecosystem/architecture.js) and the capability that connects them, then the company pages.
  const vi = lang === 'vi';
  const links = [
    ['ecosystem', vi ? 'Hệ sinh thái HMV' : 'HMV Ecosystem'],
    ['ecosystem/agri-trade', vi ? 'Thương mại nông sản' : 'Agricultural Trade'],
    ['trade-solutions', vi ? 'Tìm nguồn & Thương mại quốc tế' : 'Sourcing & International Trade'],
    ['logistics', vi ? 'Dịch vụ logistics' : 'Logistics Services'],
    ['packaging-logistics', vi ? 'Đóng gói & Vận chuyển' : 'Packaging & Freight'],
    ['supply-chain', vi ? 'Chuỗi cung ứng tích hợp' : 'Integrated Supply Chain'],
    ['corridors', vi ? 'Thị trường' : 'Markets'],
    ['about', t.about],
    ['about/strategic-projects', vi ? 'Dự án chiến lược' : 'Strategic Projects'],
    ['activities', t.activities],
    ['insights', insightsName[lang]],
    ['regulations', regulationCopy[lang].nav],
    ['contact', t.contact],
  ];
  return (
    <footer className="site-footer premium-footer">
      <div className="content-width">
        <div className="pf-grid">
          <div className="pf-brand">
            <Link className="wordmark footer-wordmark" to="/">
              <BrandLogo />
            </Link>
            <p className="footer-slogan">Connecting the world.</p>
            <p>{t.footerLine}</p>
          </div>
          <div>
            <h3>{corporateLabels.title[lang]}</h3>
            <p className="pf-legal">
              <strong>{legalName[lang]}</strong>
              <br />
              {corporateLabels.taxId[lang]}: {taxId}
            </p>
            <p className="pf-row">
              <MapPin size={16} aria-hidden="true" />
              <span>
                <strong>{corporateLabels.operatingOffice[lang]}:</strong> {operatingOffice.address[lang]}
              </span>
            </p>
            <p className="pf-row">
              <Building2 size={16} aria-hidden="true" />
              <span>
                <strong>{corporateLabels.registeredAddress[lang]}:</strong> {registeredAddress.address[lang]}
              </span>
            </p>
            <p className="pf-management">
              <strong>{managementContact.label[lang]}:</strong>{' '}
              <a href={`mailto:${managementContact.email}`}>{managementContact.email}</a>
              {' · '}
              <a href={managementPhoneHref}>{managementContact.phone}</a>
            </p>
          </div>
          <nav aria-label={lang === 'vi' ? 'Liên kết nhanh' : 'Quick links'}>
            <h3>{lang === 'vi' ? 'Liên kết nhanh' : 'Quick links'}</h3>
            {links.map(([path, label]) => (
              <Link key={path} to={`/${path}`}>
                {label}
                <ArrowUpRight size={14} />
              </Link>
            ))}
          </nav>
          <div className="pf-map">
            <iframe
              title={
                lang === 'vi'
                  ? 'Bản đồ văn phòng giao dịch HMV Global'
                  : 'HMV Global operating office map'
              }
              src={mapSrc}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {legalName[lang]}. {t.rights}
          </span>
          <span>VIETNAM → THE WORLD</span>
        </div>
      </div>
    </footer>
  );
}
