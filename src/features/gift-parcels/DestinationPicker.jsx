import { useId, useRef, useState } from 'react';
import { CheckIcon, ChevronDown } from 'lucide-react';
import { CONTROL } from '@/components/ui/control';
import { OTHER, destinationName, searchDestinations } from '@/data/logistics/destinations';
import { pickerWords } from '@/data/logistics/giftCampaign';
import { cn } from '@/lib/utils';

/**
 * Where the gift goes: every country and territory in one field that is searched by typing, in either language, by the names people use and
 * without accents, and "somewhere else" at its end. A press opens the whole list; arrows, Enter, Escape as in any list of this kind.
 * `value`: a code, OTHER or ''; `onChange` hears every choice, the same one again too: a suggestion taken is a choice. The rest goes to the input (`aria-invalid`, `aria-describedby`).
 * @param {{ id: string, lang: string, value: string, onChange: (value: string) => void, className?: string, [prop: string]: any }} props
 */
export function DestinationPicker({ id, lang, value, onChange, className, ...props }) {
  const c = pickerWords(lang);
  const list = useId();
  const box = useRef(/** @type {HTMLUListElement | null} */ (null));
  // null: closed. What is typed is never the answer: only a choice is, so leaving the field brings the last one back.
  const [query, setQuery] = useState(/** @type {string | null} */ (null));
  const [active, setActive] = useState(0);
  const open = query !== null;
  const found = open ? [...searchDestinations(query, lang), OTHER] : [];
  const nameOf = code => (code === OTHER ? c.other : destinationName(code, lang));

  const go = index => {
    setActive(index);
    box.current?.children[index]?.scrollIntoView({ block: 'nearest' });
  };
  const search = text => {
    setQuery(text);
    go(0);
  };
  const close = () => setQuery(null);
  const pick = code => {
    close();
    onChange(code);
  };
  const onKeyDown = event => {
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      close();
    } else if (event.key === 'Enter' && open) {
      // Never the form's own submission.
      event.preventDefault();
      pick(found[active]);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (open) go((active + (event.key === 'ArrowDown' ? 1 : -1) + found.length) % found.length);
      else search('');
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
        aria-activedescendant={open ? `${list}-${found[active]}` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder={(open && nameOf(value)) || c.placeholder}
        value={open ? query : nameOf(value)}
        onChange={event => search(event.target.value)}
        onClick={() => !open && search('')}
        onKeyDown={onKeyDown}
        onBlur={close}
        className={cn(CONTROL, 'h-12 pr-10', className)}
        {...props}
      />
      <ChevronDown aria-hidden="true" className={cn('pointer-events-none absolute top-1/2 right-3 size-5 -translate-y-1/2 text-navy transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
      <div ref={box} id={list} role="listbox" aria-label={c.placeholder} hidden={!open} className="absolute inset-x-0 top-full z-50 mt-1.5 max-h-72 min-w-60 overflow-y-auto overscroll-contain rounded-xl border border-border bg-white p-1.5 shadow-[0_18px_40px_-16px_rgb(0_29_89/0.35)]">
        {found.map((code, i) => (
          <button
            key={code}
            type="button"
            tabIndex={-1}
            id={`${list}-${code}`}
            role="option"
            aria-selected={code === value}
            // The field keeps the focus, so a press here is not a way out of it.
            onMouseDown={event => event.preventDefault()}
            onClick={() => pick(code)}
            className={cn('flex min-h-11 w-full cursor-pointer items-center justify-between text-left gap-3 rounded-lg px-3 py-2 text-[15px] text-ink', i === active ? 'bg-sky' : 'hover:bg-sky/60', code === OTHER && 'font-semibold text-brand')}
          >
            {nameOf(code)}
            {code === value && <CheckIcon className="size-4 shrink-0 text-brand" aria-hidden="true" />}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="sr-only">{open && found.length === 1 && c.none}</p>
    </div>
  );
}
