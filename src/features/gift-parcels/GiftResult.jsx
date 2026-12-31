import { useRef, useState } from 'react';
import { CircleAlert, CircleCheck, ClipboardCheck, Copy } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { CARD, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { quotePath } from '@/data/logistics/freight';
import { Link } from '@/lib/navigation';
import { IntakeAnswer } from '@/features/inquiries/IntakeAnswer';
import { cn } from '@/lib/utils';
import { LIMITS } from './rules';
import { needsWord, vietnamTime } from './season';

/** The item or parcel a refusal is about, in the visitor's own words. */
function subject(at, form, c) {
  if (!at) return '';
  const [p, i] = at.match(/\d+/g).map(Number);
  const parcel = `${c.check.parcel} ${p + 1}`;
  if (i === undefined) return `${parcel} `;
  const { name, kind } = form.parcels[p].items[i];
  return `${parcel}, ${name.trim() || c.check.kinds[kind]}: `;
}

/** The message, to copy by hand: copying sends nothing, and says so. Beside a form that sends (`sends`) it is the lesser action. */
function Draft({ c, draft, sends, domId, onCopied }) {
  const box = useRef(/** @type {HTMLTextAreaElement | null} */ (null));
  const [said, setSaid] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setSaid(c.result.copied);
      onCopied();
    } catch {
      box.current?.focus();
      box.current?.select();
      setSaid(c.result.manual);
    }
  };
  return (
    <div className="grid gap-3">
      <FormField id={domId('draft')} label={c.result.draft}>
        {() => <Textarea id={domId('draft')} ref={box} readOnly value={draft} className="text-sm leading-relaxed" />}
      </FormField>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="button" variant={sends ? 'outline' : undefined} size="pill" onClick={copy}>
          <Copy aria-hidden="true" />
          {c.result.copy}
        </Button>
        <output className="text-sm font-semibold text-navy">{said}</output>
      </div>
      <p className="text-sm leading-relaxed text-ink-muted">{sends ? c.result.notSent : c.result.channel}{!sends && <>{' '}<Link to={quotePath({ need: 'unsure' })} className={TEXT_LINK}>{c.result.contact}</Link></>}</p>
    </div>
  );
}

/** HMV has the request: its reference, and what happens now. */
export function GiftSent({ c, lang, sent, heading, onAgain }) {
  return (
    <section data-sent className={cn(CARD, 'grid gap-4 border-brand/40 p-5 sm:p-6')}>
      <h3 ref={heading} tabIndex={-1} className={cn(H3, 'flex items-start gap-2.5 text-[19px] outline-none')}>
        <CircleCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden="true" />
        {c.result.sent}
      </h3>
      <IntakeAnswer lang={lang} result={sent} maybeStored={false} />
      <p className={TEXT}>{c.result.sentNext}</p>
      <Button type="button" variant="outline" size="pill" className="justify-self-start" onClick={onAgain}>{c.result.another}</Button>
    </section>
  );
}

/**
 * What the check says of this very parcel, in words that never pass a late or full lane for a parcel HMV only has to look at. `place`: its
 * destination in a sentence.
 */
function verdict({ lane, options, cutoff }, c, lang, place) {
  if (!options.length) return { title: c.result.review, text: c.result.reviewText };
  const { title, text } = c.result.states[options[0] === 'earlier' ? 'missed' : lane];
  return { title: title(place), text: typeof text === 'function' ? text(vietnamTime(cutoff, lang)) : text };
}

const List = ({ children }) => <ul className="grid list-disc gap-2 pl-5 text-[15px] leading-relaxed text-ink">{children}</ul>;

/**
 * The answer of the check: what cannot go and what to do about it, what is left when the parcel is not taken as its sender meant, or what
 * HMV has to review. Never "accepted". The next step is to send the request (`sends`, with its form as `children`) or, where HMV takes
 * none, to prepare the text. `status`: the lane as it is now.
 */
export function GiftResult({ c, lang, form, result, status, sends, draft, heading, domId, message, onRequest, onCopied, onPrepare, onChangeDay, children }) {
  const stopped = result.status === 'OUT_OF_SCOPE';
  // Where the site takes no request at the moment, a question cannot be sent either: the text to keep.
  const kept = result.lane === 'pending' ? 'pending' : 'later';
  const options = (result.options ?? []).map(code => (code === 'advice' && !sends ? kept : code));
  const { title, text } = stopped ? { title: c.result.stop, text: '' } : verdict(result, c, lang, c.draft.places[form.route]);
  const held = stopped || options.length > 0;
  const Icon = held ? CircleAlert : ClipboardCheck;
  const note = code => (typeof c.notes[code] === 'function' ? c.notes[code](vietnamTime(result.cutoff, lang)) : c.notes[code]);
  return (
    <section data-result={result.status} data-lane-state={result.lane} aria-labelledby={domId('result')} className={cn(CARD, 'grid gap-4 p-5 sm:p-6', stopped ? 'border-destructive/40' : held ? 'border-amber-400' : 'border-brand/40')}>
      <h3 id={domId('result')} ref={heading} tabIndex={-1} className={cn(H3, 'flex items-start gap-2.5 text-[19px] outline-none')}>
        <Icon className={cn('mt-0.5 size-5 shrink-0', stopped ? 'text-destructive' : held ? 'text-amber-600' : 'text-brand')} aria-hidden="true" />
        {title}
      </h3>
      {!options.length && status}
      {text && <p className={TEXT}>{text}</p>}
      {stopped && <List>{result.stops.map(({ code, at }) => <li key={code + at}>{subject(at, form, c)}{c.stops[code]}</li>)}</List>}
      {options.length > 0 && (
        <div className="grid gap-2">
          <h4 className={H3}>{c.result.left}</h4>
          <List>{options.map(code => <li key={code} data-option={code}>{c.result.options[code]}</li>)}</List>
          {options[0] === 'earlier' && <Button type="button" variant="outline" size="chip" className="justify-self-start font-semibold" onClick={onChangeDay}>{c.result.changeDay}</Button>}
        </div>
      )}
      {result.notes?.length > 0 && (
        <div className="grid gap-2">
          {options.length > 0 && <h4 className={H3}>{c.result.alsoNote}</h4>}
          <List>{result.notes.map(code => <li key={code}>{note(code)}</li>)}</List>
        </div>
      )}
      {!stopped && (
        <div className="grid gap-4 border-t border-border pt-4">
          <h4 className={H3}>{c.result.next[sends ? 'send' : 'draft']}</h4>
          <FormField id={domId('origin')} label={c.result.origin} error={message('origin')}>
            {aria => <Input id={domId('origin')} value={form.origin} maxLength={LIMITS.origin} onChange={e => onRequest({ origin: e.target.value }, 'origin')} {...aria} />}
          </FormField>
          {needsWord(result.lane, result.offer) && <ConsentField id={domId('after')} checked={form.after} onChange={after => onRequest({ after }, 'after')} error={message('after')}>{c.result.agree[result.offer]}</ConsentField>}
          {children}
          {!draft && <Button type="button" variant={sends ? 'link' : undefined} size={sends ? 'text' : 'pill'} className={cn('justify-self-start', sends && 'min-h-11')} onClick={onPrepare}>{c.result[sends ? 'prepareInstead' : 'prepare']}</Button>}
          {draft && <Draft key={draft} c={c} draft={draft} sends={sends} domId={domId} onCopied={onCopied} />}
        </div>
      )}
    </section>
  );
}
