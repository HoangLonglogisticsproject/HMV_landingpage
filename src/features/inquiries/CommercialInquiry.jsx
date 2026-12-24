'use client';
import { Suspense, useId, useState } from 'react';
import { BrandIcon } from '@/components/common/BrandMark';
import { H2, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { contactPage, generalLogisticsForm } from '@/data/contactPage';
import { RouteAssessmentForm } from '@/features/route-assessment/RouteAssessmentForm';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link, useSearchParams } from '@/lib/navigation';
import { contactSelection } from './contactParams';
import { QuickRfq } from './QuickRfq';

// The Contact page's inquiry interface: one choice between the four business needs, each with the intake that takes it. The
// two lanes with a form here keep it mounted while another lane is shown, so switching never discards what was typed. The
// forms are the existing ones, not copies: agricultural products are the Quick RFQ (POST /api/inquiry), shipments the
// general logistics inquiry of the route-assessment form (POST /api/logistics-inquiry); a product to source opens the
// Trade Desk's sourcing request, a fulfillment partnership leads to its own assessment form. The analytics sources are
// `contact_<lane>`; the buyer's answers never reach analytics (lib/analytics.js).
const LANES = [
  { id: 'agriculture', brand: 'agri-trade' },
  { id: 'logistics', brand: 'border-trade' },
  { id: 'sourcing', brand: 'sourcing' },
  { id: 'fulfillment', brand: 'commerce-network' },
];
const CARD = 'flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-border bg-white p-3.5 transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:shadow-[inset_0_0_0_1px_var(--brand)]';

/** A lane's heading and lead, above its form or its call to action. */
function LaneIntro({ title, text }) {
  return (
    <div className="grid gap-2">
      <h2 className={H2}>{title}</h2>
      <p className={TEXT}>{text}</p>
    </div>
  );
}

function Inquiry({ lang, initial }) {
  const uid = useId();
  const c = contactPage[lang];
  const [lane, setLane] = useState(initial.lane);
  return (
    <div className="grid gap-7">
      <RadioGroup value={lane} onValueChange={setLane} aria-labelledby={`${uid}-lanes`} className="sm:grid-cols-2">
        <p id={`${uid}-lanes`} className="text-[15px] font-semibold text-navy sm:col-span-full">{c.lanes.label}</p>
        {LANES.map(({ id, brand }) => (
          <label key={id} data-brand={brand} className={CARD}>
            <BrandIcon id={brand} className="size-10" />
            <span className="grid gap-0.5">
              <span className="text-[15px] leading-snug font-bold text-navy">{c.lanes[id].name}</span>
              <span className="text-[13px] text-ink-muted">{c.lanes[id].brand}</span>
            </span>
            <RadioGroupItem value={id} className="ml-auto" />
          </label>
        ))}
      </RadioGroup>
      <section hidden={lane !== 'agriculture'} aria-label={c.lanes.agriculture.name}>
        <QuickRfq lang={lang} initialProduct={initial.product} source="contact_agriculture" guidance={false} copy={c.rfq} />
      </section>
      <section hidden={lane !== 'logistics'} aria-label={c.lanes.logistics.name} className="grid gap-4">
        <LaneIntro title={generalLogisticsForm[lang].title} text={generalLogisticsForm[lang].lead} />
        <p>
          <Link to="/logistics/vietnam-cambodia-consolidation#route-assessment" className={TEXT_LINK}>{c.consolidation}</Link>
        </p>
        <RouteAssessmentForm kind="general" lang={lang} copy={generalLogisticsForm[lang]} source="contact_logistics" />
      </section>
      {['sourcing', 'fulfillment'].map(id => (
        <section key={id} hidden={lane !== id} aria-label={c.lanes[id].name} className="grid justify-items-start gap-5 rounded-2xl border border-border/70 bg-sky p-6 sm:p-8">
          <LaneIntro title={c.lanes[id].title} text={c.lanes[id].text} />
          <PageCta cta={c.lanes[id].cta} source={`contact_${id}`} />
        </section>
      ))}
    </div>
  );
}

/**
 * Reads the URL (`?product=`, `?service=`) when the forms mount; it needs the client's search params. A link to this page
 * with another selection (a different product or lane) is a new request and starts the forms again.
 */
function InquiryFromUrl({ lang }) {
  const initial = contactSelection(useSearchParams());
  return <Inquiry key={`${initial.lane}:${initial.product}`} lang={lang} initial={initial} />;
}

/** Render inside the page; the fallback of a prerendered page is the agricultural lane, which the URL then refines. */
export function CommercialInquiry({ lang }) {
  return (
    <Suspense fallback={<Inquiry lang={lang} initial={{ lane: 'agriculture', product: undefined }} />}>
      <InquiryFromUrl lang={lang} />
    </Suspense>
  );
}
