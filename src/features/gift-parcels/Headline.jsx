import { cn } from '@/lib/utils';

/** The campaign's headline in its two lines: the second in the accent face and the red of Tết. `lines`: data/logistics/giftCampaign.js. */
export function Headline({ lines, className }) {
  return (
    <span className={cn('block font-display font-extrabold tracking-[-0.045em] text-navy', className)}>
      {lines[0]}{' '}
      <span className="block font-accent font-bold tracking-[-0.015em] text-[#b3192e] italic">{lines[1]}</span>
    </span>
  );
}
