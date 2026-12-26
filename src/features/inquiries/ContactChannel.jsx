import { useId } from 'react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ChannelIcon } from './ChannelIcon';
import { CHANNELS, MESSAGING_LIMIT, isApp } from './messaging';
import { messagingCopy } from './messagingCopy';
import { PhoneField } from './PhoneField';

// The preferred channel and the account on it, as the Contact form shows them: the channels in a list, then one field that
// is the number or the ID of the chosen one. The rules and the words of the other forms' MessagingPreference (messaging.js,
// messagingCopy.js): optional, one at most, an app with a consent of its own.
// On a narrow phone the names do not fit beside a radio in two columns: the border and the tint mark the choice, and below 360 px it is one column.
const ROW = 'relative flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-white px-3 py-1.5 transition-colors last:col-span-full has-focus-visible:ring-3 has-focus-visible:ring-ring/50 hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky';

/** @param {{ lang: 'en' | 'vi', c: any, preference: string, onChange: (channel: string) => void }} props `c`: the form's copy */
export function ChannelList({ lang, c, preference, onChange }) {
  const id = useId();
  const words = messagingCopy(lang, preference);
  return (
    <div className="grid gap-3">
      <div className="grid gap-0.5">
        <h3 id={id} className={H3}>{words.title}</h3>
        <p className="text-[13px] text-ink-muted">
          {c.channelLead} <span>({words.optional})</span>
        </p>
      </div>
      <RadioGroup value={preference} onValueChange={onChange} aria-labelledby={id} className="gap-2 min-[360px]:grid-cols-2 lg:grid-cols-1 lg:gap-1.5">
        {Object.entries(CHANNELS).map(([channel, { name }]) => (
          <label key={channel} className={ROW}>
            <RadioGroupItem value={channel} className="min-[360px]:max-[420px]:absolute min-[360px]:max-[420px]:inset-0 min-[360px]:max-[420px]:size-full min-[360px]:max-[420px]:opacity-0" />
            <ChannelIcon channel={channel} />
            <span className="grid min-w-0 flex-1 lg:flex lg:items-baseline lg:gap-1.5">
              <span className="text-sm leading-tight font-semibold text-ink">{name}</span>
              <span className="text-xs text-ink-muted">{c.channels[channel]}</span>
            </span>
          </label>
        ))}
      </RadioGroup>
      {preference && <Button type="button" variant="link" size="text" className="min-h-8 justify-self-start text-[13px]" onClick={() => onChange('')}>{words.clear}</Button>}
    </div>
  );
}

/**
 * The one contact field besides the email: a phone number with its country (optional; the number of WhatsApp or Zalo when one of
 * them is chosen), or the ID or number on an app that has IDs. Email asks nothing more: it is the address already given. `phone` and `account` are kept apart, so changing one's mind loses nothing.
 */
export function ChannelAccount({ lang, c, id, preference, phone, account, errors, onPhone, onPhoneLeft, onAccount }) {
  const app = isApp(preference);
  const words = messagingCopy(lang, preference);
  const field = app ? 'contact.messaging' : 'contact.phone';
  const wrong = errors.includes(field);
  const byId = CHANNELS[preference]?.account === 'id';
  const shared = { id: id(field), 'data-field': field, 'aria-required': app || undefined };
  if (preference === 'email') return <p className="text-[13px] text-ink-muted">{words.email}</p>;
  if (byId) {
    return (
      <FormField key="id" id={id(field)} label={words.label} error={wrong ? words.errors[field] : null}>
        {aria => (
          <Input {...shared} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder={c.hints.account} maxLength={MESSAGING_LIMIT} value={account} onChange={e => onAccount(e.target.value)} {...aria} />
        )}
      </FormField>
    );
  }
  return (
    <FormField key="phone" id={id(field)} label={app ? words.label : c.labels.phone} note={app ? undefined : `(${c.optional})`} error={wrong ? (phone ? c.errors.phone : words.errors[field]) : null}>
      {aria => (
        <PhoneField
          {...shared}
          lang={lang}
          value={phone}
          onChange={onPhone}
          onBlur={e => {
            // Leaving for the country is not leaving the number.
            if (e.relatedTarget?.dataset.slot !== 'phone-country') onPhoneLeft();
          }}
          {...aria}
        />
      )}
    </FormField>
  );
}

/** The consent to be written to on the chosen app; nothing without one. */
export function ChannelConsent({ lang, id, preference, checked, errors, onChange }) {
  if (!isApp(preference)) return null;
  const words = messagingCopy(lang, preference);
  return (
    <ConsentField id={id('consent.messaging')} data-field="consent.messaging" checked={checked} onChange={onChange} error={errors.includes('consent.messaging') ? words.errors['consent.messaging'] : null}>
      {words.consent}
    </ConsentField>
  );
}
