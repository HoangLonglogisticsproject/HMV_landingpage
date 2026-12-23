import { ArrowRight } from 'lucide-react';
import { BUTTON } from '@/components/common/pageClasses';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { TradeDeskButton } from './TradeDeskButton';

// The secondary look of a call to action beside the main one.
const SECONDARY = 'border border-brand bg-white text-navy hover:bg-brand-soft';

/**
 * A page's call to action: `{ desk: true, label }` opens the Trade Desk (the agricultural catalogue) with `source`, and
 * `{ desk: true, mode: 'sourcing', label }` opens it on a sourcing request for a product outside the catalogue; `{ to, label }`
 * is a link (a logistics inquiry, a route assessment), since the desk is not a logistics consultant. `secondary`: the
 * outlined look, beside a main call to action.
 */
export function PageCta({ cta, source, secondary = false }) {
  if (cta.desk) {
    // The shared Button keeps one line and never shrinks: a long label ("Request Vietnam & Cambodia Agricultural Supply")
    // would widen a phone's page, so it may wrap there (one line from the sm width up, where the text beside it gives way); a
    // one-line label keeps the button's 40 px.
    return (
      <TradeDeskButton
        size="lg"
        source={source}
        mode={cta.mode}
        variant={secondary ? 'outline' : undefined}
        className="h-auto min-h-10 shrink py-2 whitespace-normal sm:whitespace-nowrap"
      >
        {cta.label}
        <ArrowRight className="size-4" aria-hidden="true" />
      </TradeDeskButton>
    );
  }
  return (
    <Link to={cta.to} className={cn(BUTTON, secondary && SECONDARY)}>
      {cta.label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}

/**
 * One call to action per need (data/ecosystem/ecosystem.js `intents`): agricultural supply (the catalogue), a sourcing
 * request (a product outside it), a logistics inquiry. Each goes to the intake that takes it; the first is the main one.
 */
export function IntentCtas({ intents, source }) {
  return intents.map((cta, i) => <PageCta key={cta.source} cta={cta} source={`${source}_${cta.source}`} secondary={i > 0} />);
}
