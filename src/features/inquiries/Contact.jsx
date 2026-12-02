import { ArrowUpRight, ClipboardList } from 'lucide-react';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { copy } from '@/data/hmv';

// The call-to-action band at the foot of an inner page (DetailLayout): it opens the HMV Trade Desk. The Contact page itself
// is views/contact/ContactView (the inquiry forms and the corporate information).
export function Contact({ lang }) {
  const t = copy[lang];
  return (
    <section className="section-pad contact-section">
      <div className="content-width">
        <div className="contact-heading">
          <div>
            <p className="eyebrow">{t.contactLabel}</p>
            <h2>{t.contactTitle}</h2>
            <p>{t.contactText}</p>
          </div>
          <TradeDeskButton variant="secondary" size="lg" source="home_contact">
            <ClipboardList size={16} />
            {t.support}
            <ArrowUpRight />
          </TradeDeskButton>
        </div>
      </div>
    </section>
  );
}
