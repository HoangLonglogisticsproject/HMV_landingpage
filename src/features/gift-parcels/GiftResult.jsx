import { useRef, useState } from 'react';
import { CircleAlert, CircleCheck, ClipboardCheck, Copy } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { CARD, H3, TEXT } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { IntakeAnswer } from '@/features/inquiries/IntakeAnswer';
import { cn } from '@/lib/utils';
import { LIMITS } from './rules';
import { TET_OVER, vietnamTime } from './season';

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
      <p className="text-sm leading-relaxed text-ink-muted">{sends ? c.result.notSent : c.result.channel}</p>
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
 * The answer of the check: what cannot go and what to do about it, or what HMV has to review. Never "accepted". The next step is to
 * send the request (`sends`, with its form as `children`) or, where HMV takes none, to prepare the text.
 */
export function GiftResult({ c, lang, form, result, status, sends, draft, heading, domId, message, onRequest, onCopied, onPrepare, children }) {
  const stopped = result.status === 'OUT_OF_SCOPE';
  const Icon = stopped ? CircleAlert : ClipboardCheck;
  const note = code => (typeof c.notes[code] === 'function' ? c.notes[code](vietnamTime(result.cutoff, lang)) : c.notes[code]);
  return (
    <section data-result={result.status} aria-labelledby={domId('result')} className={cn(CARD, 'grid gap-4 p-5 sm:p-6', stopped ? 'border-destructive/40' : 'border-brand/40')}>
      <h3 id={domId('result')} ref={heading} tabIndex={-1} className={cn(H3, 'flex items-start gap-2.5 text-[19px] outline-none')}>
        <Icon className={cn('mt-0.5 size-5 shrink-0', stopped ? 'text-destructive' : 'text-brand')} aria-hidden="true" />
        {stopped ? c.result.stop : c.result.review}
      </h3>
      {status}
      {!stopped && <p className={TEXT}>{c.result.reviewText}</p>}
      <ul className="grid list-disc gap-2 pl-5 text-[15px] leading-relaxed text-ink">
        {stopped
          ? result.stops.map(({ code, at }) => <li key={code + at}>{subject(at, form, c)}{c.stops[code]}</li>)
          : result.notes.map(code => <li key={code}>{note(code)}</li>)}
      </ul>
      {!stopped && (
        <div className="grid gap-4 border-t border-border pt-4">
          <h4 className={H3}>{c.result.next[sends ? 'send' : 'draft']}</h4>
          <FormField id={domId('origin')} label={c.result.origin} error={message('origin')}>
            {aria => <Input id={domId('origin')} value={form.origin} maxLength={LIMITS.origin} onChange={e => onRequest({ origin: e.target.value }, 'origin')} {...aria} />}
          </FormField>
          {result.takes && TET_OVER.includes(result.lane) && <ConsentField id={domId('after')} checked={form.after} onChange={after => onRequest({ after }, 'after')} error={message('after')}>{c.result.after}</ConsentField>}
          {children}
          {!draft && <Button type="button" variant={sends ? 'link' : undefined} size={sends ? 'text' : 'pill'} className={cn('justify-self-start', sends && 'min-h-11')} onClick={onPrepare}>{c.result[sends ? 'prepareInstead' : 'prepare']}</Button>}
          {draft && <Draft key={draft} c={c} draft={draft} sends={sends} domId={domId} onCopied={onCopied} />}
        </div>
      )}
    </section>
  );
}
