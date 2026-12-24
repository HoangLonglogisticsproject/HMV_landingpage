import { ArrowDown, ArrowRight, Check, Plus } from 'lucide-react';
import { CtaBand, PageHero, PointColumns, Section, SectionHeading } from '@/components/common/PageParts';
import { BUTTON, BUTTON_SECONDARY, CARD, FOCUS, H3, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { architecture } from '@/data/ecosystem/architecture';
import { vnCambodiaConsolidation } from '@/data/logistics/vnCambodiaConsolidation';
import { RouteAssessmentForm } from '@/features/route-assessment/RouteAssessmentForm';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// The Vietnam–Cambodia consolidation page body (data/logistics/vnCambodiaConsolidation.js), the service page of HMV Border
// Trade: who it is for, when consolidation fits, the workflow, the corridor and its route assessment, what HMV needs, the
// boundaries, questions, then the route assessment form (the page's one conversion). Server-rendered text and links; the
// form is the client island. The hero and the corridor link back to the brand's page (/logistics).

/** The form's anchor; the calls to action link to it. */
export const FORM_ID = 'route-assessment';

function Checks({ items, className }) {
  return (
    <ul className={cn('flex flex-col gap-3 text-[15px] leading-snug text-ink', className)}>
      {items.map(item => (
        <li key={item} className="flex gap-2.5">
          <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** What a route assessment covers, beside the hero's text. */
function AssessmentPanel({ panel }) {
  return (
    <aside aria-labelledby="assessment-panel-title" className={cn(CARD, 'flex flex-col gap-5 p-6 shadow-[0_24px_48px_-32px_rgb(0_41_123/.45)] sm:p-7')}>
      <h2 id="assessment-panel-title" className={cn(H3, 'text-[19px]')}>{panel.title}</h2>
      <Checks items={panel.items} />
      <p className="border-t border-border pt-4 text-sm leading-relaxed text-ink-muted">{panel.note}</p>
    </aside>
  );
}

function Fit({ fit }) {
  return (
    <Section id="when-to-consolidate" title={fit.title} text={fit.text} band>
      <div className="grid gap-5 md:grid-cols-2">
        {[fit.ltl, fit.ftl].map(side => (
          <div key={side.title} className={cn(CARD, 'flex flex-col gap-4 p-6')}>
            <h3 className={H3}>{side.title}</h3>
            <Checks items={side.items} />
          </div>
        ))}
      </div>
      <p className={TEXT}>{fit.note}</p>
    </Section>
  );
}

/** The nine steps, numbered in the order the cargo goes through them. */
function Workflow({ workflow }) {
  return (
    <Section id="workflow" title={workflow.title} text={workflow.text}>
      <ol className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-3">
        {workflow.steps.map((step, i) => (
          <li key={step.title} className="flex gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-brand/35 bg-white font-display text-[15px] font-bold text-brand">{i + 1}</span>
            <div className="flex flex-col gap-1 pt-1.5">
              <h3 className={H3}>{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </Section>
  );
}

/** Questions as one list of native disclosure widgets: keyboard-operable, the answers in the server HTML; no FAQ data. */
function Faq({ faq }) {
  return (
    <Section id="faq" title={faq.title}>
      <ul className="max-w-[880px] divide-y divide-border border-y border-border">
        {faq.items.map(({ q, a }) => (
          <li key={q}>
            <details className="group">
              <summary className={cn('flex cursor-pointer list-none items-center gap-3 py-4 font-semibold text-navy hover:text-brand [&::-webkit-details-marker]:hidden', FOCUS)}>
                <Plus className="size-4 shrink-0 text-brand group-open:rotate-45 motion-safe:transition-transform" aria-hidden="true" />
                {q}
              </summary>
              <p className={cn(TEXT, 'pr-4 pb-5 pl-7')}>{a}</p>
            </details>
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** @param {{ lang: 'en' | 'vi' }} props */
export function ConsolidationView({ lang }) {
  const { hero, audience, fit, workflow, corridor, info, boundaries, faq, form, closing } = vnCambodiaConsolidation[lang];
  const brand = architecture(lang).brands.find(({ id }) => id === 'border-trade');
  return (
    <div data-brand={brand.id}>
      <PageHero
        lang={lang}
        trail={[{ name: brand.name, path: brand.path }, { name: hero.crumb, path: '/logistics/vietnam-cambodia-consolidation' }]}
        title={hero.h1}
        lead={hero.lead}
        aside={<AssessmentPanel panel={hero.panel} />}
      >
        <div className="flex flex-wrap gap-3">
          <a href={`#${FORM_ID}`} className={BUTTON}>
            {hero.cta}
            <ArrowDown className="size-4" aria-hidden="true" />
          </a>
          <Link to={brand.path} className={BUTTON_SECONDARY}>{hero.secondary}</Link>
        </div>
        <ul className="grid gap-x-6 gap-y-2 pt-1 text-[15px] font-medium text-ink sm:grid-cols-2">
          {hero.points.map(point => (
            <li key={point} className="flex items-center gap-2">
              <Check className="size-4 shrink-0 text-brand" aria-hidden="true" />
              {point}
            </li>
          ))}
        </ul>
      </PageHero>

      <Section id="audience" title={audience.title} text={audience.text}>
        <PointColumns items={audience.items} className="lg:grid-cols-4" />
      </Section>
      <Fit fit={fit} />
      <Workflow workflow={workflow} />

      <Section id="corridor" title={corridor.title} text={corridor.text} band>
        <PointColumns items={corridor.items} className="lg:grid-cols-4" />
        <Link to={`${brand.path}#cross-border`} className={TEXT_LINK}>
          {corridor.hub}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Section>

      <Section id="shipment-information" title={info.title} text={info.text}>
        <Checks items={info.items} className="grid gap-x-10 gap-y-3.5 sm:grid-cols-2" />
      </Section>

      <Section id="boundaries" title={boundaries.title} text={boundaries.text} band>
        <ul className={cn(CARD, 'flex flex-col divide-y divide-border/70 px-6')}>
          {boundaries.items.map(text => (
            <li key={text} className="py-4 text-[15px] leading-relaxed text-ink">
              <span className="block max-w-[90ch]">{text}</span>
            </li>
          ))}
        </ul>
      </Section>

      <Faq faq={faq} />

      <section id={FORM_ID} aria-labelledby={`${FORM_ID}-title`} className="bg-sky">
        <div className={cn(WIDTH, 'grid gap-8 py-12 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)] lg:gap-12 lg:py-16')}>
          <SectionHeading id={`${FORM_ID}-title`} title={form.title} text={form.lead} />
          <RouteAssessmentForm lang={lang} copy={form} source={`${lang}_route_assessment`} />
        </div>
      </section>

      <CtaBand title={closing.title} text={closing.text}>
        <Link to="/contact?service=logistics" className={BUTTON}>{closing.cta}</Link>
      </CtaBand>
    </div>
  );
}
