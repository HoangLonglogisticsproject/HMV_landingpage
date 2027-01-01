import { Building2, MapPin } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { FOCUS, WIDTH } from '@/components/common/pageClasses';
import { insightsName } from '@/data/articles/insights';
import { companyFacts, corporateLabels, managementPhoneHref } from '@/data/company/companyFacts';
import { architecture } from '@/data/ecosystem/architecture';
import { copy } from '@/data/hmv';
import { catalogueCopy, productCategories } from '@/data/productCategories';
import { regulationCopy } from '@/data/regulations';
import { CATALOGUE_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const TEXT = {
  en: { about: 'The parent brand of a B2B ecosystem for international trade, sourcing and supply chain coordination, based in Vietnam.', services: 'Our Services', company: 'HMV Global', ecosystem: 'Our Ecosystems', network: 'Global Network', packaging: 'Packaging and handling', strategic: 'Strategic projects', privacy: 'Privacy notice', map: 'HMV Global operating office map' },
  vi: { about: 'Thương hiệu mẹ của hệ sinh thái B2B về thương mại quốc tế, tìm nguồn hàng và điều phối chuỗi cung ứng, đặt tại Việt Nam.', services: 'Dịch vụ', company: 'HMV Global', ecosystem: 'Hệ sinh thái', network: 'Mạng lưới toàn cầu', packaging: 'Đóng gói và xếp dỡ', strategic: 'Dự án chiến lược', privacy: 'Thông báo quyền riêng tư', map: 'Bản đồ văn phòng giao dịch HMV Global' },
};
// The map shows the operating office, never the registered address. Its `referrerPolicy` gives Google the site's origin only, never the
// page or its campaign tags (owner's decision).
const MAP = `https://www.google.com/maps?q=${encodeURIComponent(companyFacts.operatingOffice.mapQuery)}&z=15&output=embed`;
const TITLE = 'font-display text-[15px] font-bold text-navy';
const LINK = cn('rounded-sm text-sm leading-snug text-ink-muted underline-offset-4 hover:text-brand hover:underline', FOCUS);

/** The site's footer: every page of the architecture (the brands, the catalogue, the company), then the corporate facts. */
export function Footer({ lang }) {
  const t = TEXT[lang];
  const { brands, supplyChain } = architecture(lang);
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;
  const columns = [
    { title: t.services, links: brands.map(brand => [brand.path, brand.name]) },
    { title: catalogueCopy(lang).name, links: [[CATALOGUE_PATH, catalogueCopy(lang).all], ...productCategories(lang).map(({ id, name }) => [`/products/${id}`, name])] },
    {
      title: t.company,
      links: [
        ['/ecosystem', t.ecosystem],
        [supplyChain.path, supplyChain.name],
        ['/corridors', t.network],
        ['/packaging-logistics', t.packaging],
        ['/about', copy[lang].about],
        ['/about/strategic-projects', t.strategic],
        ['/activities', copy[lang].activities],
        ['/insights', insightsName[lang]],
        ['/regulations', regulationCopy[lang].nav],
        ['/contact', copy[lang].contact],
      ],
    },
  ];
  return (
    <footer data-site-footer className="border-t border-sky-deep bg-sky">
      <div className={cn(WIDTH, 'flex flex-col gap-10 pt-14 pb-8')}>
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_1.3fr]">
          <div className="flex flex-col gap-3">
            <Link className="wordmark w-fit" to="/">
              <BrandLogo />
            </Link>
            <p className="font-display text-[15px] font-semibold text-brand">Connecting the world.</p>
            <p className="max-w-[320px] text-sm leading-relaxed text-ink-muted">{t.about}</p>
          </div>
          {columns.map(({ title, links }) => (
            <nav key={title} aria-label={title} className="flex flex-col gap-4">
              <p className={TITLE}>{title}</p>
              <ul className="flex flex-col gap-2.5">
                {links.map(([path, label]) => (
                  <li key={path}>
                    <Link to={path} className={LINK}>{label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="grid items-start gap-8 border-t border-sky-deep pt-8 lg:grid-cols-[1.6fr_1fr]">
          <div className="flex flex-col gap-3 text-sm leading-relaxed text-ink-muted">
            <p>
              <strong className={cn(TITLE, 'block')}>{legalName[lang]}</strong>
              {corporateLabels.taxId[lang]}: {taxId}
            </p>
            <p className="flex gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
              <span>{corporateLabels.operatingOffice[lang]}: {operatingOffice.address[lang]}</span>
            </p>
            <p className="flex gap-2.5">
              <Building2 className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
              <span>{corporateLabels.registeredAddress[lang]}: {registeredAddress.address[lang]}</span>
            </p>
            <p className="flex flex-wrap gap-x-4 text-[13px]">
              <span>{managementContact.label[lang]}:</span>
              <a className={cn(LINK, 'text-[13px]')} href={`mailto:${managementContact.email}`}>{managementContact.email}</a>
              <a className={cn(LINK, 'text-[13px]')} href={managementPhoneHref}>{managementContact.phone}</a>
            </p>
          </div>
          <iframe title={t.map} src={MAP} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" className="h-[190px] w-full rounded-2xl border border-sky-deep" />
        </div>
        <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-sky-deep pt-6 text-[13px] text-ink-muted max-sm:pr-16">
          <span suppressHydrationWarning>© {new Date().getFullYear()} {legalName[lang]}. {copy[lang].rights}</span>
          <Link to="/privacy" className={cn(LINK, 'text-[13px]')}>{t.privacy}</Link>
        </div>
      </div>
    </footer>
  );
}
