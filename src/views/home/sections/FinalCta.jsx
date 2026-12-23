'use client';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { focusQuickRfq } from '@/features/inquiries/focus';
import { openTradeDesk } from '@/features/trade-desk/open';
import { Link } from '@/lib/navigation';
import { track } from '@/lib/analytics';
import styles from './HomeSections.module.css';

// The end of the page: a reminder of the lanes, not a second form. "Get Supply Proposal" takes the buyer back to the Quick
// RFQ at the top (with what they have typed there); the HMV Trade Desk is the assisted lane (a catalogue product or a
// sourcing request for another one); a shipment goes to the logistics inquiry. No mailbox or name is offered here:
// inquiries enter through the forms (the Contact page carries the corporate information).
export function FinalCta({ lang }) {
  const vi = lang === 'vi';
  return (
    <section data-final-cta aria-labelledby="final-cta-title" className="bg-(image:--day-sky) py-16 max-[600px]:py-12">
      <div className="content-width grid gap-6">
        <div className="grid gap-5">
          <h2 id="final-cta-title" className={`${styles.heading} max-w-[640px] font-['Plus_Jakarta_Sans'] text-3xl leading-tight font-extrabold text-balance text-ink max-[600px]:text-[26px]`}>{vi ? 'Sẵn sàng trao đổi nhu cầu thu mua của bạn?' : 'Ready to discuss your sourcing requirement?'}</h2>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3">
            <Button type="button" size="lg" className="day-cta rfq-submit" onClick={() => { track('home_supply_plan_click', { source: 'final', locale: lang }); focusQuickRfq(); }}>{vi ? 'Nhận phương án cung ứng' : 'Get Supply Proposal'}<ArrowRight size={18} /></Button>
            <button type="button" className="text-link inline-flex min-h-11 items-center" onClick={() => openTradeDesk({ source: 'home_final_assisted' })}>{vi ? 'Trao đổi với HMV Trade Desk' : 'Ask HMV Trade Desk'}<ArrowUpRight size={18} /></button>
            <Link to="/contact?service=logistics" className="text-link inline-flex min-h-11 items-center">{vi ? 'Yêu cầu logistics' : 'Logistics inquiry'}<ArrowUpRight size={18} /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}
