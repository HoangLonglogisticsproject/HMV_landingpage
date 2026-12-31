import { ArrowRight } from 'lucide-react';
import { GIFTS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { TEXT_LINK, WIDTH } from './pageClasses';

/**
 * The line that sends individuals from a logistics page to their own, away from the B2B forms. A page is given it (`c`:
 * data/logistics/giftParcels.js giftEntry) while the gift page is open (src/next/pageOpen.ts). `from`: the page it is on.
 */
export function GiftEntry({ c, from }) {
  return (
    <section aria-label={c.title} className={cn(WIDTH, 'pb-12 lg:pb-16')}>
      <p className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-border py-5 text-[15px] text-ink-muted">
        {c.text}
        <Link to={`${GIFTS_PATH}?from=${from}`} className={TEXT_LINK}>
          {c.title}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </p>
    </section>
  );
}
