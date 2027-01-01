import { Check, ChevronLeft } from 'lucide-react';
import { FOCUS, WIDTH } from '@/components/common/pageClasses';
import { cn } from '@/lib/utils';
import { STEPS } from './steps';

/** Where the visitor is: on a wide screen every step, those behind lead back; on a phone the step's name over four bars, and the way back. */
export function Stepper({ c, step, onGo }) {
  const at = STEPS.indexOf(step);
  const canGoBack = at > 0 && step !== 'done';
  return (
    <nav aria-label={c.label} className="border-b border-border bg-white">
      <div className={cn(WIDTH, 'grid gap-2.5 py-3.5 lg:hidden')}>
        <div className="flex min-h-7 items-center justify-between gap-4 text-[14px] font-semibold">
          <p className="flex items-center gap-1 text-brand">
            {canGoBack && (
              <button type="button" aria-label={c.back} onClick={() => onGo(STEPS[at - 1])} className={cn('-my-2 -ml-3 grid size-11 cursor-pointer place-items-center rounded-full', FOCUS)}>
                <ChevronLeft className="size-5" aria-hidden="true" />
              </button>
            )}
            {c.at(at + 1, STEPS.length)}
          </p>
          <p className="text-navy">{c.names[step]}</p>
        </div>
        <div aria-hidden="true" className="grid grid-cols-4 gap-2">
          {STEPS.map((id, i) => <span key={id} className={cn('h-1 rounded-full', i <= at ? 'bg-brand' : 'bg-border')} />)}
        </div>
      </div>
      <ol className={cn(WIDTH, 'hidden items-center justify-between py-5 lg:flex')}>
        {STEPS.map((id, i) => {
          const isDone = i < at;
          const mark = (
            <>
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-full font-display text-[15px] font-bold', i === at && 'bg-brand text-white', isDone && 'bg-sky-deep text-brand', i > at && 'bg-muted text-ink-muted')}>
                {isDone ? <Check className="size-4.5" aria-hidden="true" /> : i + 1}
              </span>
              {c.names[id]}
            </>
          );
          return (
            <li key={id} aria-current={i === at ? 'step' : undefined} className={cn('flex items-center gap-3.5 text-[16px]', i > 0 && "flex-1 before:mx-6 before:h-px before:flex-1 before:content-['']", i <= at ? 'before:bg-brand/50' : 'before:bg-border', i === at && 'font-semibold text-brand', isDone && 'text-navy', i > at && 'text-ink-muted')}>
              {isDone && canGoBack
                ? <button type="button" onClick={() => onGo(id)} className={cn('flex min-h-11 cursor-pointer items-center gap-3.5 rounded-full pr-3 hover:text-brand', FOCUS)}>{mark}</button>
                : mark}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
