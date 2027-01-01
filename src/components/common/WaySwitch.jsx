import { PlaneLanding, PlaneTakeoff } from 'lucide-react';
import { cn } from '@/lib/utils';

const SIDE = 'flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-2 text-center text-[15px] leading-tight font-semibold text-ink-muted max-[419px]:gap-1 max-[419px]:px-1 max-[419px]:text-[14px] transition-colors hover:text-brand has-checked:bg-brand has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand sm:px-6';

/**
 * From Vietnam, or to it: the one question that comes before every other. `words`: `legend`, `out` and `in`; `name`: the group's, one per page.
 * @param {{ name: string, way: string, words: { legend: string, out: string, in: string }, onChange: (way: 'out' | 'in') => void, className?: string }} props
 */
export const WaySwitch = ({ name, way, words, onChange, className }) => (
  <fieldset className={cn('grid grid-cols-2 gap-1 rounded-2xl border border-sky-deep bg-white p-1', className)}>
    <legend className="sr-only">{words.legend}</legend>
    {/** @type {['out', typeof PlaneTakeoff][]} */ ([['out', PlaneTakeoff], ['in', PlaneLanding]]).map(([side, Icon]) => (
      <label key={side} className={SIDE}>
        <input type="radio" name={name} value={side} checked={way === side} onChange={() => onChange(side)} className="sr-only" />
        <Icon className="size-5 shrink-0 max-[419px]:size-4.5 max-[379px]:hidden" aria-hidden="true" />
        {words[side]}
      </label>
    ))}
  </fieldset>
);
