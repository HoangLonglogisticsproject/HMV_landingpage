import { ArrowRight } from 'lucide-react';
import { BUTTON } from '@/components/common/pageClasses';
import { Link } from '@/lib/navigation';
import { TradeDeskButton } from './TradeDeskButton';

/**
 * A page's call to action: `{ desk: true, label }` opens the Trade Desk (the agricultural path) with `source`, and
 * `{ desk: true, mode: 'sourcing', label }` opens it on a sourcing request for a product outside the catalogue; `{ to, label }`
 * is a link (a logistics inquiry, a route assessment), since the desk is not a logistics consultant.
 */
export function PageCta({ cta, source }) {
  if (cta.desk) {
    // The shared Button keeps one line and never shrinks: a long label ("Request Vietnam & Cambodia Agricultural Supply")
    // would widen a phone's page, so it may wrap there (one line from the sm width up, where the text beside it gives way); a
    // one-line label keeps the button's 40 px.
    return (
      <TradeDeskButton size="lg" source={source} mode={cta.mode} className="h-auto min-h-10 shrink py-2 whitespace-normal sm:whitespace-nowrap">
        {cta.label}
        <ArrowRight className="size-4" aria-hidden="true" />
      </TradeDeskButton>
    );
  }
  return (
    <Link to={cta.to} className={BUTTON}>
      {cta.label}
      <ArrowRight className="size-4" aria-hidden="true" />
    </Link>
  );
}
