import { ArrowRight, ArrowUpRight, Check, Copy, Plus } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { products } from '@/data/hmv';
import { VOLUME_UNITS } from '@/features/trade-desk/rules';
import { LIMITS } from '@/features/trade-desk/validation';
import { cn } from '@/lib/utils';
import { MessagingPreference } from './MessagingPreference';
import styles from './QuickRfq.module.css';

// The Quick RFQ's screens. Presentational: state, validation and submission live in QuickRfq.jsx. `id(key)` is the DOM
// id of a control (the focus handling and the labels share it); `error(field)` the message of a field with an error.

// The card: white, a soft shadow (it never sits over a photograph).
const CARD = 'rfq-form grid gap-x-5 gap-y-4 rounded-2xl border border-border/70 bg-white p-5 shadow-[0_18px_40px_-28px_rgb(15_23_42/.35)] min-[641px]:px-7 min-[641px]:py-6 min-[1240px]:gap-4 min-[1240px]:px-6';
// `strip`: a compact horizontal layout, the card's cells in a grid: intro, product, destination, volume and Continue in one
// row from 1240 px; the intro above and the four controls in a row from 1000 px; two columns from 641 px; one column
// below. The same elements, only placed.
const STRIP = 'min-[641px]:grid-cols-2 min-[641px]:items-end min-[1000px]:grid-cols-[minmax(192px,1fr)_minmax(160px,1fr)_minmax(240px,1.4fr)_auto] min-[1240px]:grid-cols-[minmax(236px,1.2fr)_minmax(205px,1.1fr)_minmax(180px,1fr)_minmax(252px,1.3fr)_auto]';
const TITLE = `${styles.heading} font-['Plus_Jakarta_Sans'] leading-snug font-extrabold text-navy outline-none`;
// The step's one submit button: the width of a phone, its own on a wider screen.
const SUBMIT = 'w-full justify-self-start sm:w-auto';

/** A quiet action in words, a finger high. */
function TextButton({ className, ...props }) {
  return <Button type="button" variant="link" size="text" className={cn('min-h-11 text-sm', className)} {...props} />;
}

/** `1 Requirement → 2 Contact`: the step the buyer is on is marked (aria-current), the one behind them checked. */
function Progress({ c, step }) {
  const names = [['requirement', c.stepRequirement], ['contact', c.stepContact]];
  const at = names.findIndex(([name]) => name === step);
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-ink-muted" aria-label={c.progress}>
      {names.map(([name, text], i) => (
        <li key={name} aria-current={i === at ? 'step' : undefined} className={`flex items-center gap-2 ${i === at ? 'text-ink' : ''}`}>
          <span className={`grid size-6 place-items-center rounded-full text-xs ${i === at ? 'bg-brand text-white' : 'border border-border bg-white'}`} aria-hidden="true">
            {i < at ? <Check size={14} /> : i + 1}
          </span>
          {text}
          {i < names.length - 1 && <ArrowRight size={14} className="ml-1" aria-hidden="true" />}
        </li>
      ))}
    </ol>
  );
}

/** Step 1: product (unless a product page fixes it), destination, volume and its unit. */
export function RequirementStep({ c, lang, id, error, values, unit, units, locked, strip, onChange }) {
  return (
    <>
      {locked ? (
        <p className="text-[15px] text-ink"><span className="text-ink-muted">{c.product}:</span> <strong>{locked[lang]}</strong></p>
      ) : (
        <FormField id={id('product')} label={c.product} error={error('product')}>
          {aria => (
            <NativeSelect id={id('product')} required value={values.product} onChange={e => onChange('product', e.target.value)} {...aria}>
              <option value="" disabled>{c.chooseProduct}</option>
              {products.map(p => <option key={p.id} value={p.id}>{p[lang]}</option>)}
            </NativeSelect>
          )}
        </FormField>
      )}
      <FormField id={id('destination')} label={c.destination} error={error('destination')}>
        {aria => (
          <Input id={id('destination')} required autoComplete="off" maxLength={LIMITS.destination} placeholder={c.destinationPlaceholder} value={values.destination} onChange={e => onChange('destination', e.target.value)} {...aria} />
        )}
      </FormField>
      <FormField id={id('volume.amount')} label={c.volume} error={error('volume.amount')}>
        {aria => (
          <div className={cn('grid gap-2', strip ? 'sm:grid-cols-[minmax(0,1fr)_minmax(0,9rem)]' : 'sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)]')}>
            <Input id={id('volume.amount')} required inputMode="decimal" autoComplete="off" maxLength={LIMITS['volume.amount']} placeholder={c.amountPlaceholder} value={values.amount} onChange={e => onChange('amount', e.target.value)} {...aria} />
            <NativeSelect aria-label={c.unit} value={unit} onChange={e => onChange('unit', e.target.value)}>
              {units.map(name => <option key={name} value={name}>{VOLUME_UNITS[name][lang]}</option>)}
            </NativeSelect>
          </div>
        )}
      </FormField>
      <Button type="submit" size="pill" className={SUBMIT}>{c.continue}<ArrowRight /></Button>
    </>
  );
}

const submitLabel = (c, status) => ({ sending: c.sending, failed: c.retry, unconfirmed: c.retry })[status] ?? c.submit;

/** Step 2: company, work email, the preferred channel, the optional details folded away, consent, the send and, after a failure, the retry. */
export function ContactStep({ c, lang, id, error, errors, values, messaging, summary, more, status, strip, onChange, onMessagingChange, onMoreChange, onEdit, onMailto }) {
  const sending = status === 'sending';
  // In a strip the contact step is a wide card of two columns from 900 px: the pairs side by side, the rest across.
  const wide = strip ? 'min-[900px]:col-span-2' : '';
  return (
    <fieldset disabled={sending} className={cn('m-0 grid min-w-0 gap-4 border-0 p-0', strip && 'min-[641px]:col-span-full min-[900px]:grid-cols-2 min-[900px]:gap-x-5')}>
      <div className={cn('flex items-start justify-between gap-3', wide)}>
        <h3 id={id('heading')} tabIndex={-1} className={`${TITLE} text-xl`}>{c.contactTitle}</h3>
        <TextButton className="-mt-2.5 shrink-0" onClick={onEdit}>{c.edit}</TextButton>
      </div>
      <p className={cn('-mt-2 text-[13px] text-ink-muted', wide)}>
        <span className="sr-only">{c.requirement}: </span>
        {[summary.product, summary.destination, summary.volume].join(' · ')}
      </p>
      <FormField id={id('contact.company')} label={c.company} error={error('contact.company')}>
        {aria => (
          <Input id={id('contact.company')} required autoComplete="organization" maxLength={LIMITS['contact.company']} value={values.company} onChange={e => onChange('company', e.target.value)} {...aria} />
        )}
      </FormField>
      <FormField id={id('contact.email')} label={c.email} error={error('contact.email')}>
        {aria => (
          <Input id={id('contact.email')} type="email" required autoComplete="email" inputMode="email" maxLength={LIMITS['contact.email']} value={values.email} onChange={e => onChange('email', e.target.value)} {...aria} />
        )}
      </FormField>
      <MessagingPreference fold lang={lang} id={id} held={messaging} phone={values.phone} errors={errors} onChange={onMessagingChange} className={wide} />
      <Collapsible open={more} onOpenChange={onMoreChange} className={cn('grid gap-4', wide)}>
        <CollapsibleTrigger asChild>
          <TextButton className="justify-self-start">
            <Plus aria-hidden="true" />
            {c.more}
          </TextButton>
        </CollapsibleTrigger>
        <CollapsibleContent className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id={id('contact.name')} label={c.name} note={c.optional} error={error('contact.name')}>
              {aria => (
                <Input id={id('contact.name')} autoComplete="name" maxLength={LIMITS['contact.name']} value={values.name} onChange={e => onChange('name', e.target.value)} {...aria} />
              )}
            </FormField>
            <FormField id={id('contact.phone')} label={c.phone} note={c.optional} error={error('contact.phone')}>
              {aria => (
                <Input id={id('contact.phone')} type="tel" autoComplete="tel" maxLength={LIMITS['contact.phone']} value={values.phone} onChange={e => onChange('phone', e.target.value)} {...aria} />
              )}
            </FormField>
          </div>
          <FormField id={id('notes')} label={c.notes} note={c.optional} error={error('notes')}>
            {aria => (
              <Textarea id={id('notes')} maxLength={LIMITS.notes} value={values.notes} onChange={e => onChange('notes', e.target.value)} {...aria} />
            )}
          </FormField>
        </CollapsibleContent>
      </Collapsible>
      {/* Honeypot: hidden from people and assistive technology; bots fill it. */}
      <input className="desk-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={values.website} onChange={e => onChange('website', e.target.value)} />
      <ConsentField id={id('consent.contact')} checked={values.consent} onChange={checked => onChange('consent', checked)} error={error('consent.contact')} className={wide}>
        {c.consent} <a className="font-semibold text-brand underline underline-offset-2" href={lang === 'vi' ? '/vi/privacy' : '/privacy'} target="_blank" rel="noopener">{c.privacy}</a>
      </ConsentField>
      {(status === 'failed' || status === 'unconfirmed') && (
        <Alert id={id('failed')} tabIndex={-1} className={wide}>
          {status === 'unconfirmed' ? <p>{c.unconfirmed}</p> : <p>{onMailto ? c.failed : c.failedRetry}</p>}
          {status === 'failed' && onMailto && <TextButton onClick={onMailto}>{c.mailto}</TextButton>}
        </Alert>
      )}
      <div className={cn('flex flex-wrap items-center gap-x-5 gap-y-2', wide)}>
        <Button type="submit" size="pill" className={SUBMIT} aria-busy={sending}>
          {submitLabel(c, status)}
          <ArrowUpRight />
        </Button>
        <p className="text-[13px] text-ink-muted">{c.noCommitment}</p>
      </div>
    </fieldset>
  );
}

/**
 * The form: the page's own heading (`intro`, with the first step: the second has its own), the progress and the step. In
 * a strip the heading and the progress are the first cell of the grid (a row of their own with the second step).
 */
export function Steps({ c, step, intro, strip, onSubmit, children }) {
  // The intro and the progress: across the card from 641 px (side by side from 1000), the first cell of the row from 1240.
  const first = step === 'requirement'
    ? 'min-[641px]:col-span-full min-[1000px]:flex min-[1000px]:items-center min-[1000px]:justify-between min-[1240px]:col-span-1 min-[1240px]:grid'
    : 'col-span-full';
  return (
    <form className={cn(CARD, strip && STRIP)} onSubmit={onSubmit} noValidate aria-label={c.form}>
      <div className={strip ? `grid gap-3 ${first}` : 'contents'}>
        {step === 'requirement' && intro}
        <Progress c={c} step={step} />
      </div>
      {children}
    </form>
  );
}

/** The accepted inquiry: its reference (copyable where the browser allows) and the way to send another. */
export function SentState({ c, id, reference, copied, strip, onCopy, onAnother }) {
  return (
    <section className={cn(CARD, strip && 'min-[641px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[641px]:items-center')} aria-labelledby={id('sent')}>
      <span className="grid size-10 place-items-center rounded-full bg-(--farm-green-ink) text-white" aria-hidden="true"><Check size={22} /></span>
      <div className="grid gap-2">
        <h3 id={id('sent')} tabIndex={-1} className={`${TITLE} text-2xl`}>{c.sentTitle}</h3>
        <p className="flex flex-wrap items-center gap-x-3 text-[15px] text-ink">
          <span>{c.reference}: <strong className="font-mono text-base font-bold tracking-wide">{reference}</strong></span>
          {typeof navigator !== 'undefined' && navigator.clipboard && (
            <TextButton onClick={onCopy}>
              {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
              {copied ? c.copied : c.copy}
            </TextButton>
          )}
        </p>
        <p className="text-[15px] text-ink-muted">{c.sentText}</p>
      </div>
      <TextButton className="justify-self-start" onClick={onAnother}>{c.another}</TextButton>
    </section>
  );
}

/** The assisted lane: the HMV Trade Desk, for a buyer who needs guidance. */
export function Guidance({ c, id, onOpen }) {
  return (
    <aside aria-labelledby={id('assist')} className="flex flex-col gap-3 rounded-2xl border border-border bg-white/95 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h3 id={id('assist')} className={`${styles.heading} text-sm leading-snug font-bold text-ink`}>{c.assistTitle}</h3>
        <p className="text-[13px] text-ink-muted">{c.assistText}</p>
      </div>
      <Button type="button" variant="outline" size="pill" className="min-h-11 shrink-0 text-sm" onClick={onOpen}>{c.assistCta}</Button>
    </aside>
  );
}
