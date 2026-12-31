'use client';
import { useContext } from 'react';
import { ArrowRight } from 'lucide-react';
import { FOCUS, TEXT_LINK } from '@/components/common/pageClasses';
import { expressDestinations, expressWords } from '@/data/logistics/expressDestinations';
import { track } from '@/lib/analytics';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import { ChosenDestination } from './chosenDestination';
import { LaneFlag } from './LaneFlag';
import { requestOf } from './season';

/**
 * The nine destinations HMV puts first, all seen at once: three to a row, on a phone too. Each is a link to the form with its country, which
 * works before the page does; then the form above takes it in place. One that HMV stopped says so and leads nowhere.
 * `state`: season.js seasonAt.
 */
export function ExpressDestinations({ lang, state }) {
  const c = expressWords(lang);
  const form = useContext(ChosenDestination);
  const choose = to => event => {
    if (!form?.current) return;
    event.preventDefault();
    if (to) track('destination_select', { destination: to.toLowerCase(), source: 'express_grid', locale: lang });
    form.current(to);
  };
  return (
    <div className="grid gap-6">
      <ul className="grid grid-cols-3 gap-x-2.5 gap-y-5 sm:gap-x-5 lg:gap-x-6 lg:gap-y-8">
        {expressDestinations(lang).map(({ id, name, place, photo }) => {
          const request = requestOf(state, id) ?? 'closed';
          const card = (
            <>
              <span className="block overflow-hidden rounded-xl bg-sky-deep lg:rounded-2xl">
                <Image
                  src={`/media/${photo.file}`}
                  alt={place}
                  width={photo.width}
                  height={photo.height}
                  sizes="(max-width: 639px) 50vw, (max-width: 1240px) 36vw, 426px"
                  loading="lazy"
                  decoding="async"
                  className={cn('aspect-square w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none sm:aspect-[3/2]', request === 'closed' && 'opacity-50 grayscale')}
                />
              </span>
              <span className="flex items-start gap-1.5 font-display text-[14px] leading-tight font-bold text-navy sm:items-center sm:gap-2.5 sm:text-[19px]">
                <LaneFlag id={id} className="mt-px w-4 sm:mt-0 sm:w-6" />
                {name}
              </span>
              <span className={cn('flex items-center gap-1.5 text-[12.5px] leading-snug sm:text-[14.5px]', request === 'closed' ? 'text-ink-muted' : 'font-semibold text-brand')}>
                {c.ask[request]}
                {request !== 'closed' && <ArrowRight className="size-4 shrink-0 max-sm:hidden" aria-hidden="true" />}
              </span>
            </>
          );
          return (
            <li key={id} data-express={id} data-request={request}>
              {request === 'closed'
                ? <div className="grid gap-1.5 sm:gap-2">{card}</div>
                : <a href={`?to=${id.toLowerCase()}#request`} onClick={choose(id)} className={cn('group grid gap-1.5 rounded-xl sm:gap-2', FOCUS)}>{card}</a>}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-border pt-3 text-[15px] text-ink">
        {state.elsewhere === 'check' && <p>{c.elsewhere} <a href="#request" onClick={choose('')} className={cn(TEXT_LINK, 'min-h-11')}>{c.other}</a></p>}
        <p className="text-[13px] text-ink-muted">{c.photos}</p>
      </div>
    </div>
  );
}
