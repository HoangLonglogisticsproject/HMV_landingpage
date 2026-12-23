'use client';
import { Button } from '@/components/ui/button';
import { track } from '@/lib/analytics';
import { focusQuickRfq } from './focus';

/**
 * Takes the buyer to the page's Quick RFQ (QuickRfqStrip), where they left it. `source`: the button's place on the page
 * (hero, sticky, final). The event keeps the name it has had since the form was on the homepage, so its history goes on.
 */
export function RfqButton({ lang, source, className, children }) {
  const go = () => {
    track('home_supply_plan_click', { source, locale: lang });
    focusQuickRfq();
  };
  return <Button type="button" size="pill" className={className} onClick={go}>{children}</Button>;
}
