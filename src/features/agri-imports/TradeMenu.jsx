'use client';
import { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';
import { CARD, FOCUS } from '@/components/common/pageClasses';
import { tradeMenu } from '@/data/agriImports';
import { CATALOGUE_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const ROW = cn('flex min-h-11 flex-col justify-center rounded-lg px-3 py-2 hover:bg-(--tone-wash)', FOCUS);
const Entry = ({ to, name, text, current }) => (
  <li>
    <Link to={to} className={ROW} aria-current={current === to ? 'page' : undefined}>
      <span className="text-[15px] font-semibold text-navy">{name}</span>
      <span className="text-[13px] text-ink-muted">{text}</span>
    </Link>
  </li>
);

/**
 * The two directions of HMV AgriTrade, inside its own pages: exports (the catalogue) and imports, by market. A native
 * disclosure, so its links are in the page's HTML and it opens by mouse, touch or keyboard without a script; the script only closes it on
 * Escape and outside. `imports`: the markets whose page may be shown; none, no menu. `up`: opens above
 * its button, where what follows would cover or cut the list. Beside other buttons it takes a row of its own on a phone (`className`): a row
 * that breaks only once the web fonts have arrived pushes the page down.
 * @param {{ lang: 'en' | 'vi', imports: string[], current?: string, up?: boolean, className?: string }} props
 */
export function TradeMenu({ lang, imports, current, up = false, className }) {
  const menu = useRef(/** @type {HTMLDetailsElement | null} */ (null));
  useEffect(() => {
    const close = event => {
      const box = menu.current;
      if (!box?.open || (event.type === 'keydown' ? event.key !== 'Escape' : box.contains(event.target))) return;
      box.open = false;
      if (event.type === 'keydown') box.querySelector('summary')?.focus();
    };
    const events = ['keydown', 'pointerdown', 'focusin'];
    for (const name of events) document.addEventListener(name, close);
    return () => {
      for (const name of events) document.removeEventListener(name, close);
    };
  }, []);
  if (!imports.length) return null;
  const c = tradeMenu(lang, imports);
  return (
    <nav aria-label={c.label} className={cn('relative z-30', className)}>
      <details ref={menu} data-trade-menu className="group">
        <summary className={cn('inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full border border-(--tone)/60 bg-white px-4.5 text-[15px] font-semibold whitespace-nowrap text-(--tone-ink) max-sm:gap-1.5 max-sm:px-3.5 max-sm:text-[14px] [&::-webkit-details-marker]:hidden', FOCUS)}>
          {c.label}
          <ChevronDown className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        </summary>
        <div className={cn(CARD, up ? 'bottom-full mb-2' : 'top-full mt-2', 'absolute left-0 grid w-[min(320px,calc(100vw-40px))] gap-1 p-2 shadow-xl')}>
          <ul><Entry to={CATALOGUE_PATH} name={c.exports} text={c.exportsText} current={current} /></ul>
          <p className="border-t border-border px-3 pt-3 text-[13px] font-semibold text-(--tone-ink)">{c.imports}</p>
          <ul>{c.markets.map(entry => <Entry key={entry.to} {...entry} current={current} />)}</ul>
        </div>
      </details>
    </nav>
  );
}
