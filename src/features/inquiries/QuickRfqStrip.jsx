'use client';
import { cn } from '@/lib/utils';
import { H3, WIDTH } from '@/components/common/pageClasses';
import { QuickRfq } from './QuickRfq';
import { quickRfqCopy } from './quickRfqCopy';

// The Quick RFQ as a compact strip across the page (`#initiate-trade`, the target of every call to action that says
// "Request a quotation": RfqButton, StickyRfqCta): the one QuickRfq of the HMV Global AgriTrade page and of the catalogue pages. The
// page offers the HMV Trade Desk elsewhere, so the form's own "Need guidance?" row (which carries what was typed) appears
// once the buyer has started.
export function QuickRfqStrip({ lang, source, className }) {
  const c = quickRfqCopy[lang];
  return (
    <section id="initiate-trade" aria-label={c.form} className={cn(WIDTH, className)}>
      <QuickRfq
        lang={lang}
        source={source}
        strip
        guidance="started"
        intro={(
          <div className="grid gap-1.5">
            <h2 id="rfq-title" className={cn(H3, 'text-[19px] leading-tight')}>{c.title}</h2>
            <p className="text-[13px] leading-snug text-ink-muted">{c.lead}</p>
          </div>
        )}
      />
    </section>
  );
}
