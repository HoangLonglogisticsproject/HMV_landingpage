import { DetailLayout } from '@/components/layout/DetailLayout';
import { CARD, H3, TEXT, WIDTH } from '@/components/common/pageClasses';
import { contactPage } from '@/data/contactPage';
import { copy } from '@/data/hmv';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry';
import { CorporateInformation } from '@/features/inquiries/CorporateInformation';
import { PageCta } from '@/features/trade-desk/PageCta';
import { cn } from '@/lib/utils';

// Contact page body, shared by both languages: the inquiry interface (one lane per business need) on the left, the HMV Trade
// Desk and the corporate identity, visibly secondary, on the right. On a phone the order is the heading, the need and its
// form, the Trade Desk, the corporate identity and the management contact.
export function ContactView({ lang }) {
  const c = contactPage[lang];
  return (
    <DetailLayout lang={lang} trail={[{ name: copy[lang].contact, path: '/contact' }]} title={c.title} description={c.lead} contactCta={false}>
      <div className={cn(WIDTH, 'grid items-start gap-10 py-10 min-[901px]:grid-cols-[minmax(0,64fr)_minmax(0,36fr)] min-[901px]:py-14 lg:gap-14')}>
        <CommercialInquiry lang={lang} />
        <aside className="grid gap-5">
          <section aria-labelledby="trade-desk-title" className={cn(CARD, 'grid justify-items-start gap-3 bg-sky p-6')}>
            <h2 id="trade-desk-title" className={H3}>{c.tradeDesk.title}</h2>
            <p className={TEXT}>{c.tradeDesk.text}</p>
            <PageCta cta={{ desk: true, label: c.tradeDesk.cta }} source="contact_trade_desk" secondary />
          </section>
          <CorporateInformation lang={lang} />
        </aside>
      </div>
    </DetailLayout>
  );
}
