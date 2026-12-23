import { Info } from 'lucide-react';
import { CtaBand, LinkCard, PageHero, Section } from '@/components/common/PageParts';
import { CARD } from '@/components/common/pageClasses';
import { linePath } from '@/data/ecosystem/architecture';
import { products } from '@/data/hmv';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { IntentCtas } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Operations } from './Operations';

// /supply-chain: HMV's integrated supply chain, the capability that connects the business lines, not a line or a service
// of its own, and not logistics under another name. The steps of a transaction, each with who performs it and the line
// that serves it; how an agricultural trade runs through them (Operations); the three lines and the agricultural products;
// one call to action per need.
export function SupplyChainView({ lang }) {
  const c = ecosystem(lang);
  const { labels, supplyChain: sc } = c;
  const lineOf = id => c.lines.find(line => line.id === id);
  return (
    <>
      <PageHero eyebrow={sc.eyebrow} title={sc.title} lead={sc.lead}>
        <p className="max-w-[720px] border-l-2 border-brand pl-4 text-[15px] leading-relaxed text-navy">{sc.difference}</p>
      </PageHero>

      <Section id="steps" title={sc.stepsTitle}>
        <ol className="grid gap-4 md:grid-cols-2 lg:grid-cols-5">
          {sc.steps.map((step, i) => (
            <li key={step.title} data-delivery={step.delivery} className={cn(CARD, 'flex flex-col gap-2 p-5')}>
              <span className="text-xs font-semibold text-brand">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="text-base leading-snug font-semibold text-navy">{step.title}</h3>
              <p className="text-sm leading-relaxed text-ink-muted">{step.text}</p>
              <p className="mt-auto text-xs font-semibold text-ink">{labels[step.delivery]}</p>
              {step.lines.length > 0 && (
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                  {step.lines.map(id => (
                    <Link key={id} to={linePath(id)} className="font-semibold text-brand underline-offset-4 hover:underline">
                      {lineOf(id).name}
                    </Link>
                  ))}
                </p>
              )}
            </li>
          ))}
        </ol>
        <p data-legal-note className="flex max-w-[860px] gap-2 text-sm leading-relaxed text-ink-muted">
          <Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          {labels.ecosystemNote}
        </p>
      </Section>

      <Operations lang={lang} full />

      <Section id="business-lines" title={sc.linesTitle}>
        <ul className="grid gap-4 lg:grid-cols-3">
          {c.lines.map(line => (
            <LinkCard key={line.id} title={line.name} text={line.summary} to={linePath(line.id)} more={labels.more} />
          ))}
        </ul>
        {/* The products of Agricultural Trade, as plain links (the product pages are the money pages). */}
        <p className="flex flex-wrap items-baseline gap-x-4 gap-y-2 text-sm">
          <span className="font-semibold text-navy">{labels.products}:</span>
          {products.map(product => (
            <Link key={product.id} to={`/products/${product.id}`} className="font-semibold text-brand underline-offset-4 hover:underline">
              {product[lang]}
            </Link>
          ))}
        </p>
      </Section>

      <CtaBand title={sc.ctaTitle} text={sc.ctaText}>
        <IntentCtas intents={c.intents} source="supply_chain" />
      </CtaBand>
    </>
  );
}
