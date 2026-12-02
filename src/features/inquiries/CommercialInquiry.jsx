'use client';
import { Suspense, useId, useState } from 'react';
import { Check, Package, Sprout } from 'lucide-react';
import { contactPage, generalLogisticsForm } from '@/data/contactPage';
import { RouteAssessmentForm } from '@/features/route-assessment/RouteAssessmentForm';
import { Link, useSearchParams } from '@/lib/navigation';
import { contactSelection } from './contactParams';
import { QuickRfq } from './QuickRfq';
import styles from './CommercialInquiry.module.css';

// The Contact page's inquiry interface: one choice between the two commercial lanes, each with its own form. Both forms
// stay mounted and the inactive one is only hidden, so switching the inquiry type never discards what was typed. The
// forms are the existing ones, not copies: the agricultural lane is the Quick RFQ (POST /api/inquiry), the logistics lane
// the general logistics inquiry of the route-assessment form (POST /api/logistics-inquiry). The analytics sources are
// `contact_agriculture` and `contact_logistics`; the buyer's answers never reach analytics (lib/analytics.js).
const LANES = [
  { id: 'agriculture', Icon: Sprout },
  { id: 'logistics', Icon: Package },
];
const CARD = 'relative flex min-h-16 cursor-pointer items-start gap-3 rounded-xl border border-border bg-white p-4 transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-brand/5 has-checked:shadow-[inset_0_0_0_1px_var(--brand)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand';

function Inquiry({ lang, initial }) {
  const uid = useId();
  const c = contactPage[lang];
  const [lane, setLane] = useState(initial.lane);
  return (
    <div className="grid gap-5">
      <fieldset className="m-0 grid min-w-0 gap-3 border-0 p-0 sm:grid-cols-2">
        <legend className="mb-3 text-xs font-semibold tracking-wide text-ink-muted uppercase">{c.lanes.label}</legend>
        {LANES.map(({ id, Icon }) => (
          <label key={id} className={CARD}>
            <input type="radio" name={`${uid}-lane`} value={id} checked={lane === id} onChange={() => setLane(id)} className="peer sr-only" />
            <Icon size={22} className="mt-0.5 shrink-0 text-(--farm-green-ink)" aria-hidden="true" />
            <span className="grid gap-0.5">
              <span className="text-base font-bold text-navy">{c.lanes[id].name}</span>
              <span className="text-[13px] text-ink-muted">{c.lanes[id].hint}</span>
            </span>
            <Check size={18} className="ml-auto shrink-0 text-brand opacity-0 peer-checked:opacity-100" aria-hidden="true" />
          </label>
        ))}
      </fieldset>
      <section hidden={lane !== 'agriculture'} aria-label={c.lanes.agriculture.name}>
        <QuickRfq lang={lang} initialProduct={initial.product} source="contact_agriculture" guidance={false} copy={c.rfq} />
      </section>
      <section hidden={lane !== 'logistics'} aria-label={c.lanes.logistics.name} className="grid gap-4">
        <div className="grid gap-2">
          <h2 className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-xl font-extrabold text-navy`}>{generalLogisticsForm[lang].title}</h2>
          <p className="text-sm leading-relaxed text-ink-muted">{generalLogisticsForm[lang].lead}</p>
        </div>
        <RouteAssessmentForm kind="general" lang={lang} copy={generalLogisticsForm[lang]} source="contact_logistics" />
        <p className="text-sm">
          <Link to="/logistics/vietnam-cambodia-consolidation" className="font-semibold text-brand underline underline-offset-2">{c.consolidation}</Link>
        </p>
      </section>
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
