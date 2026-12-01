import { ArrowUpRight } from 'lucide-react';
import { DetailLayout } from '@/components/layout/DetailLayout';
import { contactPage } from '@/data/contactPage';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry';
import { CorporateInformation } from '@/features/inquiries/CorporateInformation';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import styles from '@/features/inquiries/CommercialInquiry.module.css';

// Contact page body, shared by both languages: the commercial inquiry interface on the left (about 65%), the assisted
// agricultural lane (HMV Trade Desk) and the corporate identity, visibly secondary, on the right. On a phone the order is the
// heading, the inquiry type and its form, the Trade Desk, the corporate identity and the management contact.
export function ContactView({ lang }) {
  const c = contactPage[lang];
  return (
    <DetailLayout lang={lang} title={c.title} description={c.lead} eyebrow={c.eyebrow} contactCta={false}>
      <section className="py-10 min-[901px]:py-14">
        <div className="content-width grid items-start gap-8 min-[901px]:grid-cols-[minmax(0,65fr)_minmax(0,35fr)] min-[901px]:gap-10">
          <CommercialInquiry lang={lang} />
          <aside className="grid gap-5">
            <section aria-labelledby="trade-desk-title" className="grid justify-items-start gap-3 rounded-2xl border border-brand/20 bg-brand/5 p-5">
              <h2 id="trade-desk-title" className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-base font-bold text-navy`}>{c.tradeDesk.title}</h2>
              <p className="text-sm leading-relaxed text-ink-muted">{c.tradeDesk.text}</p>
              <TradeDeskButton size="lg" variant="outline" source="contact_trade_desk">
                {c.tradeDesk.cta}
                <ArrowUpRight size={18} />
              </TradeDeskButton>
            </section>
            <CorporateInformation lang={lang} />
          </aside>
        </div>
      </section>
    </DetailLayout>
  );
}
