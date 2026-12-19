import { Building2, MapPin } from 'lucide-react';
import { companyFacts, corporateLabels, managementPhoneHref } from '@/data/company/companyFacts';
import styles from './CommercialInquiry.module.css';

// The corporate identity block of the Contact page: legal name, tax ID, the operating office and the registered address
// (told apart: neither is described as a warehouse or a logistics facility), then the management contact. The identity
// builds trust; it is deliberately quieter than the inquiry forms, and the management contact is plain subdued text, not a
// call to action: sales inquiries go through the forms (data/company/companyFacts.js).
const TERM = 'text-[11px] font-semibold tracking-wide text-ink-muted uppercase';

/** @param {{ lang: 'en' | 'vi' }} props */
export function CorporateInformation({ lang }) {
  const { legalName, taxId, operatingOffice, registeredAddress, managementContact } = companyFacts;
  return (
    <section aria-labelledby="corporate-title" className="grid gap-4 rounded-2xl border border-border/70 bg-white/60 p-5">
      <h2 id="corporate-title" className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-base font-bold text-navy`}>{corporateLabels.title[lang]}</h2>
      <div className="grid gap-1">
        <p className="text-[15px] font-semibold text-ink">{legalName[lang]}</p>
        {lang === 'vi' && <p className="text-[13px] text-ink-muted">{legalName.en}</p>}
        <p className="text-[13px] text-ink-muted">{corporateLabels.taxId[lang]}: {taxId}</p>
      </div>
      <dl className="grid gap-4">
        <div className="grid gap-1">
          <dt className={`${TERM} flex items-center gap-1.5`}><MapPin size={14} aria-hidden="true" />{corporateLabels.operatingOffice[lang]}</dt>
          <dd className="text-[14px] text-ink">{operatingOffice.address[lang]}</dd>
        </div>
        <div className="grid gap-1 border-t border-border/60 pt-4">
          <dt className={`${TERM} flex items-center gap-1.5`}><Building2 size={14} aria-hidden="true" />{corporateLabels.registeredAddress[lang]}</dt>
          <dd className="text-[14px] text-ink-muted">{registeredAddress.address[lang]}</dd>
        </div>
      </dl>
      <div className="grid gap-1 border-t border-border/60 pt-4 text-[13px] text-ink-muted">
        <h3 className={`${styles.heading} ${TERM}`}>{managementContact.label[lang]}</h3>
        <a className="w-fit break-all underline-offset-2 hover:underline" href={`mailto:${managementContact.email}`}>{managementContact.email}</a>
        <a className="w-fit underline-offset-2 hover:underline" href={managementPhoneHref}>{managementContact.phone}</a>
      </div>
    </section>
  );
}
