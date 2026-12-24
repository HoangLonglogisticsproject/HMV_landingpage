import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Plus } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { CHANNELS, MESSAGING_LIMIT, NO_MESSAGING, chooseChannel, isApp } from './messaging';
import { messagingCopy } from './messagingCopy';

// "How would you prefer us to contact you?": the one section every inquiry form shows (Quick RFQ, HMV Trade Desk, the shipment
// forms). Compact cards; the account and its consent appear only for a messaging app. The apps are named in words:
// their logos are their owners' marks.
const CARD = 'flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-white px-2.5 text-sm font-semibold text-ink transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:text-navy';

/**
 * @param {{ lang: 'en' | 'vi', id: (field: string) => string, held: typeof NO_MESSAGING, phone?: string, errors: string[], onChange: (next: typeof NO_MESSAGING) => void, fold?: boolean, className?: string }} props
 * `id`: the DOM id of a field, by its name in the request; `held`: what the form holds; `phone`: the form's phone number, which a
 * phone-based app starts with; `errors`: the names of the fields with an error; `fold`: on a phone, only the question until it is
 * tapped (the Quick RFQ, whose steps fit the screen).
 */
export function MessagingPreference({ lang, id, held, phone, errors, onChange, fold = false, className }) {
  const title = useId();
  const cards = useRef(/** @type {HTMLDivElement | null} */ (null));
  const [opened, setOpened] = useState(false);
  const { preference, messaging, consent } = held;
  const c = messagingCopy(lang, preference);
  const folded = fold && !opened && !preference;
  // The question gives way to the cards: the focus goes with it.
  const open = () => {
    flushSync(() => setOpened(true));
    /** @type {HTMLElement | null | undefined} */ (cards.current?.querySelector('[role="radio"]'))?.focus();
  };
  const error = field => (errors.includes(field) ? c.errors[field] : null);
  return (
    <div className={cn('grid min-w-0 gap-3', className)}>
      {folded && (
        <Button type="button" variant="link" size="text" className="min-h-11 justify-self-start text-left text-sm whitespace-normal sm:hidden" onClick={open}>
          <Plus aria-hidden="true" />
          {c.title}
        </Button>
      )}
      <p id={title} className={cn('text-sm font-semibold text-ink', folded && 'max-sm:hidden')}>
        {c.title} <small className="text-[11px] font-medium text-ink-muted">{c.optional}</small>
      </p>
      {/* Two cards a row on a phone, four at most. Clearing takes the cell after the seventh: nothing moves when it appears. */}
      <div ref={cards} className={cn('grid grid-cols-[repeat(auto-fill,minmax(max(7.25rem,22%),1fr))] gap-2', folded && 'max-sm:hidden')}>
        <RadioGroup value={preference} onValueChange={next => onChange(chooseChannel(held, next, phone))} aria-labelledby={title} className="contents">
          {Object.entries(CHANNELS).map(([channel, { name }]) => (
            <label key={channel} className={CARD}>
              <RadioGroupItem value={channel} />
              {name}
            </label>
          ))}
        </RadioGroup>
        {preference && <Button type="button" variant="link" size="text" className="min-h-11 justify-self-center text-[13px]" onClick={() => onChange(NO_MESSAGING)}>{c.clear}</Button>}
      </div>
      {preference === 'email' && <p className="text-[13px] text-ink-muted">{c.email}</p>}
      {isApp(preference) && (
        <div className="grid gap-1">
          <FormField id={id('contact.messaging')} label={c.label} error={error('contact.messaging')}>
            {aria => (
              <Input
                id={id('contact.messaging')}
                data-field="contact.messaging"
                required
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                inputMode={c.hint ? 'tel' : undefined}
                placeholder={c.hint}
                maxLength={MESSAGING_LIMIT}
                value={messaging}
                onChange={e => onChange({ ...held, messaging: e.target.value })}
                {...aria}
              />
            )}
          </FormField>
          <ConsentField id={id('consent.messaging')} data-field="consent.messaging" checked={consent} onChange={agreed => onChange({ ...held, consent: agreed })} error={error('consent.messaging')}>
            {c.consent}
          </ConsentField>
        </div>
      )}
    </div>
  );
}
