import { useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDown } from 'lucide-react';
import { CONTROL } from '@/components/ui/control';
import { cn } from '@/lib/utils';

/**
 * One choice from a long list, in a field that is searched by typing. A press opens the whole list; arrows, Enter, Escape as in any list of this
 * kind. `value`: an id of the list or ''; `onChange` hears every choice, the same one again too: a suggestion taken is a choice. `search`: the ids
 * that answer what was typed, the closest first; `nameOf`: an id as it is read, '' for none; `last`: the id that always ends the list; `none`:
 * what to say when nothing answers; `several`: what to say when more than one does (by how many). With it, Enter takes none of them until the visitor has
 * moved to one: a name that could be two places is never settled for them. The rest goes to the input (`aria-invalid`, `aria-describedby`).
 * @param {{ id: string, value: string, onChange: (value: string) => void, search: (query: string) => string[], nameOf: (id: string) => string, placeholder: string, none: string, several?: (count: number) => string, last?: string, className?: string, [prop: string]: any }} props
 */
export function SearchPicker({ id, value, onChange, search, nameOf, placeholder, none, several, last, className, ...props }) {
  const list = useId();
  const box = useRef(/** @type {HTMLDivElement | null} */ (null));
  // null: closed. What is typed is never the answer: only a choice is, so leaving the field brings the last one back.
  const [query, setQuery] = useState(/** @type {string | null} */ (null));
  // -1: the visitor has moved to none of the answers yet.
  const [moved, setMoved] = useState(-1);
  const open = query !== null;
  const answers = open ? search(query) : [];
  const found = open && last ? [...answers, last] : answers;
  const isUnclear = several !== undefined && answers.length > 1;
  const active = isUnclear ? moved : Math.max(moved, 0);

  const go = index => {
    setMoved(index);
    box.current?.querySelectorAll('[role=option]')[Math.max(index, 0)]?.scrollIntoView({ block: 'nearest' });
  };
  const type = text => {
    setQuery(text);
    go(-1);
  };
  const close = () => setQuery(null);
  const pick = choice => {
    close();
    onChange(choice);
  };
  const onKeyDown = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' && open) {
      // Never the form's own submission.
      event.preventDefault();
      if (found[active]) pick(found[active]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      // From none of them, down leads to the first and up to the last.
      const next = event.key === 'ArrowDown' ? active + 1 : Math.max(active, 0) - 1;
      if (!open) type('');
      else if (found.length) go((next + found.length) % found.length);
    }
  };
  return (
    <div className="relative">
      <input
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={list}
        aria-autocomplete="list"
        aria-activedescendant={open && found[active] ? `${list}-${found[active]}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={(open && nameOf(value)) || placeholder}
        value={open ? query : nameOf(value)}
        onChange={event => type(event.target.value)}
        onClick={() => !open && type('')}
        onKeyDown={onKeyDown}
        onBlur={close}
        className={cn(CONTROL, 'h-12 pr-10', className)}
        {...props}
      />
      <ChevronDown aria-hidden="true" className={cn('pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-navy transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
      <div ref={box} id={list} role="listbox" aria-label={placeholder} hidden={!open} className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-72 min-w-60 overflow-y-auto overscroll-contain rounded-xl border border-border bg-white p-1.5 shadow-[0_18px_40px_-16px_rgb(0_29_89/0.35)]">
        {isUnclear && query && <p className="px-3 pt-1.5 pb-2 text-[13px] leading-snug text-ink-muted">{several(answers.length)}</p>}
        {found.map((choice, i) => (
          <button
            key={choice}
            type="button"
            tabIndex={-1}
            id={`${list}-${choice}`}
            role="option"
            aria-selected={choice === value}
            // The field keeps the focus, so a press here is not a way out of it.
            onMouseDown={event => event.preventDefault()}
            onClick={() => pick(choice)}
            className={cn('flex min-h-11 w-full cursor-pointer items-center justify-between text-left gap-3 rounded-lg px-3 py-2 text-[15px] text-ink', i === active ? 'bg-sky' : 'hover:bg-sky/60', choice === last && 'font-semibold text-brand')}
          >
            {nameOf(choice)}
            {choice === value && <CheckIcon className="size-4 shrink-0 text-brand" aria-hidden="true" />}
          </button>
        ))}
        {open && !found.length && <p className="px-3 py-2.5 text-[14px] text-ink-muted">{none}</p>}
      </div>
      <p aria-live="polite" className="sr-only">{open && !answers.length && none}{isUnclear && query && several(answers.length)}</p>
    </div>
  );
}
