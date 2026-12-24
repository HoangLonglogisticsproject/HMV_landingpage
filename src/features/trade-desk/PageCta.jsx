import { BUTTON, BUTTON_SECONDARY } from '@/components/common/pageClasses';
import { Link } from '@/lib/navigation';
import { TradeDeskButton } from './TradeDeskButton';

/**
 * A page's call to action: `{ desk: true, label }` opens the Trade Desk (the agricultural catalogue) with `source`, and
 * `{ desk: true, mode: 'sourcing', label }` opens it on a sourcing request for a product outside the catalogue; `{ to, label }`
 * is a link (a logistics inquiry, a route assessment, the partnership request), since the desk is not a logistics
 * consultant. `secondary`: the outlined look, beside a main call to action.
 */
export function PageCta({ cta, source, secondary = false }) {
  if (!cta.desk) return <Link to={cta.to} className={secondary ? BUTTON_SECONDARY : BUTTON}>{cta.label}</Link>;
  return (
    <TradeDeskButton source={source} mode={cta.mode} variant={secondary ? 'outline' : 'default'} size="pill">
      {cta.label}
    </TradeDeskButton>
  );
}

/**
 * One call to action per need (data/ecosystem/ecosystem.js `intents`, in the brands' order): each goes to the intake that
 * takes it; the first is the main one.
 */
export function IntentCtas({ intents, source }) {
  return intents.map((cta, i) => <PageCta key={cta.source} cta={cta} source={`${source}_${cta.source}`} secondary={i > 0} />);
}
