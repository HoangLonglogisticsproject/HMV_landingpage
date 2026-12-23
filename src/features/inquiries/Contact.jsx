import { ArrowUpRight, ClipboardList, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Link } from '@/lib/navigation';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { copy } from '@/data/hmv';

// The call-to-action band at the foot of an inner page (DetailLayout): the HMV Trade Desk (a catalogue product, or a
// sourcing request for another one), and the logistics inquiry, since the desk is not a logistics consultant. The Contact
// page itself is views/contact/ContactView (the inquiry forms and the corporate information).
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
          <div className="flex flex-wrap gap-3">
            <TradeDeskButton variant="secondary" size="lg" source="home_contact">
              <ClipboardList size={16} />
              {t.support}
              <ArrowUpRight />
            </TradeDeskButton>
            <Button asChild variant="outline" size="lg">
              <Link to="/contact?service=logistics">
                <Truck size={16} />
                {t.logisticsInquiry}
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
