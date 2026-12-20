import { ArrowRight } from 'lucide-react';
import { BUTTON } from '@/components/common/pageClasses';
import { Link } from '@/lib/navigation';
import { TradeDeskButton } from './TradeDeskButton';

/**
 * A page's call to action: `{ desk: true, label }` opens the Trade Desk (the agricultural path) with `source`; `{ to, label }`
 * is a link (a logistics inquiry, a route assessment), since the desk is not a logistics consultant.
 */
export function PageCta({ cta, source }) {
  if (cta.desk) {
    return (
      <TradeDeskButton size="lg" source={source}>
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
