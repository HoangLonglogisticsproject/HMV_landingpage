import { ClipboardCheck, Handshake, MessagesSquare } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { CARD, H1, H3, HERO_SKY, LEAD, TEXT, WIDTH } from '@/components/common/pageClasses';
import { contactPage } from '@/data/contactPage';
import { copy } from '@/data/hmv';
import { CommercialInquiry } from '@/features/inquiries/CommercialInquiry';
import { CorporateInformation } from '@/features/inquiries/CorporateInformation';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const POINT_ICONS = [ClipboardCheck, MessagesSquare, Handshake];

// Contact page body, shared by both languages: the heading beside the inquiry form, on the pale sky, then the corporate
// identity. On a narrower screen the order is the heading, the form, what follows a request and the Trade Desk, then the
// corporate identity and the management contact.
/** @param {{ lang: 'en' | 'vi', others?: { id: string, to: string }[] }} props `others`: the needs the form does not take (next/otherNeeds.ts) */
export function ContactView({ lang, others = [] }) {
  const c = contactPage[lang];
  return (
    <>
      <section aria-labelledby="page-title" className={cn('-mt-(--site-content-clearance)', HERO_SKY)}>
        <div className={cn(WIDTH, 'grid items-start gap-x-8 gap-y-7 pt-7 pb-10 lg:pt-8 lg:pb-14 xl:grid-cols-[15.5rem_minmax(0,1fr)] xl:grid-rows-[auto_1fr]')}>
          <div className="flex min-w-0 flex-col items-start gap-4">
            <Breadcrumbs lang={lang} trail={[{ name: copy[lang].contact, path: '/contact' }]} className="xl:mb-6" />
            <h1 id="page-title" className={cn(H1, 'xl:text-[36px]')}>{c.title}</h1>
            <p className={cn(LEAD, 'sm:text-[16px]')}>{c.lead}</p>
          </div>
          <div className="min-w-0 rounded-2xl border border-border/70 bg-white shadow-[0_24px_60px_-40px_rgb(0_29_89/0.55)] xl:row-span-2">
            {others.length > 0 && (
              <nav aria-label={c.others.title} className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-border px-5 py-2 text-sm sm:px-7">
                <span className="font-semibold text-navy">{c.others.title}</span>
                {others.map(({ id, to }) => <Link key={id} to={to} className="inline-flex min-h-11 items-center text-brand underline underline-offset-2">{c.others[id]}</Link>)}
              </nav>
            )}
            <CommercialInquiry lang={lang} />
          </div>
          <div className="grid content-start gap-7 lg:max-xl:grid-cols-2">
            <ul className="grid gap-5">
              {c.points.map(({ title, text }, i) => {
                const Icon = POINT_ICONS[i];
                return (
                  <li key={title} className="flex gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-brand ring-1 ring-brand/20" aria-hidden="true"><Icon className="size-5" /></span>
                    <span className="grid gap-0.5">
                      <strong className="text-sm font-bold text-navy">{title}</strong>
                      <span className="text-[13px] leading-relaxed text-ink-muted">{text}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
            <section aria-labelledby="trade-desk-title" data-trade-desk-card className={cn(CARD, 'grid justify-items-start gap-3 p-5')}>
              <h2 id="trade-desk-title" className={H3}>{c.tradeDesk.title}</h2>
              <p className={cn(TEXT, 'text-sm')}>{c.tradeDesk.text}</p>
              <PageCta cta={{ desk: true, label: c.tradeDesk.cta }} source="contact_trade_desk" secondary />
            </section>
          </div>
        </div>
      </section>
      <div className={cn(WIDTH, 'py-10 lg:py-14')}>
        <CorporateInformation lang={lang} />
      </div>
    </>
  );
}
