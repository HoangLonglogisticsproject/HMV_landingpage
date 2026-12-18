import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { H2, WIDTH } from './classes';

// What the cassava procurement page's sections share (CassavaProcurement.jsx): the check list, the amount and the
// section frame. Their classes are in classes.js.

export function Checks({ items, className }) {
  return (
    <ul className={cn('flex flex-col gap-1.5 text-[13px] leading-snug text-ink', className)}>
      {items.map(item => (
        <li key={item} className="flex gap-2">
          <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
          {item}
        </li>
      ))}
    </ul>
  );
}

/** "50,000 吨/月": the amount leads, the unit follows in the label size. */
export function Amount({ value, className }) {
  const [amount, ...unit] = value.split(' ');
  return (
    <>
      <span className={cn('leading-none font-bold', className)}>{amount}</span> {unit.join(' ')}
    </>
  );
}

/** A section: its heading and intro beside the content from 1024 px, above it below. */
export function Section({ id, title, text, children }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="py-10 lg:py-12">
      <div className={cn(WIDTH, 'grid gap-5 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10')}>
        <div className="flex flex-col gap-2">
          <h2 id={`${id}-title`} className={H2}>
            {title}
          </h2>
          {text && <p className="text-sm leading-relaxed text-ink-muted">{text}</p>}
        </div>
        <div className="flex min-w-0 flex-col gap-3">{children}</div>
      </div>
    </section>
  );
}
