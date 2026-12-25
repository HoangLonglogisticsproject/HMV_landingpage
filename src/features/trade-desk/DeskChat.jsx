import { useState } from 'react';
import { ArrowUp, ArrowUpRight, Check, ChevronDown } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { products } from '@/data/hmv';
import { own } from '@/lib/own';
import { MessagingPreference } from '@/features/inquiries/MessagingPreference';
import { cn } from '@/lib/utils';
import { SOURCING_CATEGORIES, VOLUME_UNITS, asksForSupplier, asksForTraceability } from './rules';
import { fieldId, isRfqReady, summarize } from './brief';
import { LIMITS, MIN_DESCRIPTION, isAmount } from './validation';

// The HMV Trade Desk conversation and its parts. Presentational: state lives in TradeDesk.jsx. The conversation is
// derived from the requirement, so every earlier question and answer stays on screen in the current language.

/** Sends a one-line answer; `label`: its name for assistive technology. */
const SendButton = ({ label }) => (
  <Button type="submit" size="icon" className="desk-send size-12 rounded-lg" aria-label={label}>
    <ArrowUp className="size-5" aria-hidden="true" />
  </Button>
);
/** An answer ready to give with one tap. */
const Chip = ({ className, ...props }) => <Button type="button" variant="outline" size="chip" className={cn('border-border text-ink hover:text-brand', className)} {...props} />;

/** HMV's answer to a buyer who asks who the supplier is, or for their contact, or for traceability documents; null otherwise. */
const confidentialReply = (words, t) => {
  if (asksForSupplier(words)) return t.supplierContact;
  return asksForTraceability(words) ? t.traceability : null;
};

/** The product question and the buyer's answers to it: unrecognised words, a catalogue product or a sourcing request. */
function productLines({ brief, unclear, sourcing }, t, known, { hmv, you }) {
  hmv('ask-product', t.askProduct);
  unclear.forEach((words, i) => {
    you(`unclear-${i}`, words);
    hmv(`unclear-${i}-reply`, [confidentialReply(words, t), t.productUnclear].filter(Boolean));
  });
  if (sourcing || brief.sourcing) {
    you('not-listed', t.notListed);
    hmv('ask-sourcing', t.askSourcing);
    if (brief.sourcing) you('sourcing', known.product);
  } else if (brief.product) {
    you('product', brief.notes || known.product);
    const reply = confidentialReply(brief.notes, t);
    if (reply) hmv('product-reply', reply);
  }
}

/**
 * The volume question: golden passion fruit's pages ask in their buyer's words; a sourcing request says the volume may be
 * skipped; every other opener asks the general question.
 */
function volumeQuestion(brief, segment, t) {
  if (brief.sourcing) return t.askVolumeSourcing;
  return (brief.product === 'passion-fruit' && own(t.askVolumeFor, segment)) || t.askVolume;
}

/** Where the conversation stands: a sourcing request to review, a ready RFQ, or a requirement being explored. */
function closingLines({ brief, exploring }, t, known, { hmv, you }) {
  if (brief.sourcing) {
    if (exploring) you('exploring', t.skipVolume);
    if (exploring || known.volume) hmv('sourcing-review', t.sourcingReview);
  } else if (isRfqReady(brief)) hmv('ready', t.ready);
  else if (exploring) {
    you('exploring', t.exploring);
    hmv('discovery', t.discovery);
  }
}

/** The conversation so far: HMV's questions and the buyer's answers, from the requirement and the buyer's choices. */
function conversation(state, t, lang) {
  const { brief, preselected, segment } = state;
  const known = summarize(brief, lang);
  const lines = [];
  const say = { hmv: (id, text) => lines.push({ id, from: 'hmv', text }), you: (id, text) => lines.push({ id, from: 'you', text }) };
  if (!preselected) productLines(state, t, known, say);
  if (!brief.product && !brief.sourcing) return lines;
  say.hmv('ask-destination', t.askDestination);
  if (known.destination) {
    say.you('destination', known.destination);
    say.hmv('ask-volume', volumeQuestion(brief, segment, t));
    if (known.volume) say.you('volume', known.volume);
  }
  closingLines(state, t, known, say);
  return lines;
}

/** The conversation as a log: new lines are announced to assistive technology. */
export function Thread({ t, lang, ...state }) {
  return (
    <div className="desk-thread" role="log" aria-label={t.conversation}>
      {conversation(state, t, lang).map(({ id, from, text }) => (
        <div key={id} className={`desk-msg desk-msg-${from}`}>
          <span className="desk-msg-from">{from === 'hmv' ? 'HMV' : t.you}</span>
          <div className="desk-bubble">
            {[text].flat().map(p => <p key={p}>{p}</p>)}
          </div>
        </div>
      ))}
    </div>
  );
}

/** A one-line answer: the buyer's text, sent with Enter or the send button. Blank answers are not sent. */
function Composer({ uid, name, label, t, onAnswer, children, input }) {
  const [value, setValue] = useState('');
  const submit = event => {
    event.preventDefault();
    if (!value.trim()) return;
    onAnswer(value.trim());
    setValue('');
  };
  return (
    <form className="desk-composer" onSubmit={submit}>
      <Label htmlFor={fieldId(uid, name)} className="sr-only">{label}</Label>
      <div className="flex gap-2">
        <Input id={fieldId(uid, name)} autoComplete="off" value={value} onChange={e => setValue(e.target.value)} {...input} />
        <SendButton label={t.answer} />
      </div>
      {children}
    </form>
  );
}

/** "I'm still exploring": the buyer does not have to invent a destination or a volume. `label`: another wording of it. */
const ExploreButton = ({ t, onExplore, label = t.exploring }) => (
  <Chip className="justify-self-start font-semibold text-ink-muted" onClick={onExplore}>{label}</Chip>
);

/**
 * The product, typed (recognized from the catalogue's names) or chosen from the HMV products; or a product outside the
 * catalogue, described as a sourcing request (`onSourcing`). After typed words the catalogue does not know, the offer to
 * send them as a sourcing request comes first.
 */
export function ProductComposer({ uid, t, lang, onAnswer, onChoose, onSourcing, unclear = false }) {
  return (
    <Composer uid={uid} name="product" label={t.productInput} t={t} onAnswer={onAnswer} input={{ placeholder: t.productPlaceholder, maxLength: 200 }}>
      {unclear && <Chip className="justify-self-start border-brand font-semibold text-brand" onClick={onSourcing}>{t.sendAsSourcing}</Chip>}
      <fieldset className="desk-choices">
        <legend className="sr-only">{t.productChoices}</legend>
        {products.map(p => (
          <Chip key={p.id} className="desk-choice" onClick={() => onChoose(p.id)}>{p[lang]}</Chip>
        ))}
        <Chip className="desk-choice border-dashed text-ink-muted" onClick={onSourcing}>{t.notListed}</Chip>
      </fieldset>
    </Composer>
  );
}

/**
 * A sourcing request: the buyer's description of the product (3–300 characters) and its product group, both required and
 * checked again on the server. `initial`: words the buyer already typed for a product the catalogue does not know.
 */
export function SourcingComposer({ uid, t, lang, initial = '', onAnswer }) {
  const [description, setDescription] = useState(initial);
  const [category, setCategory] = useState('');
  const [errors, setErrors] = useState(/** @type {string[]} */ ([]));
  const check = (d, c) => [d.trim().length < MIN_DESCRIPTION && 'sourcing.description', !c && 'sourcing.category'].filter(Boolean);
  // A field the buyer corrects loses its error at once; an untouched one keeps its state until the next try.
  const recheck = (d, c) => {
    if (errors.length) setErrors(check(d, c).filter(f => errors.includes(f)));
  };
  const submit = event => {
    event.preventDefault();
    const found = check(description, category);
    setErrors(found);
    if (!found.length) onAnswer({ description: description.trim(), category });
  };
  const errorOf = name => (errors.includes(name) ? t.errors[name] : null);
  return (
    <form className="desk-composer" onSubmit={submit} noValidate>
      <FormField id={fieldId(uid, 'sourcing')} label={t.sourcingDescription} error={errorOf('sourcing.description')}>
        {aria => (
          <Textarea
            id={fieldId(uid, 'sourcing')}
            maxLength={LIMITS['sourcing.description']}
            placeholder={t.sourcingPlaceholder}
            value={description}
            onChange={e => {
              setDescription(e.target.value);
              recheck(e.target.value, category);
            }}
            {...aria}
          />
        )}
      </FormField>
      <FormField id={fieldId(uid, 'sourcing.category')} label={t.sourcingCategory} error={errorOf('sourcing.category')}>
        {aria => (
          <NativeSelect
            id={fieldId(uid, 'sourcing.category')}
            value={category}
            onChange={e => {
              setCategory(e.target.value);
              recheck(description, e.target.value);
            }}
            {...aria}
          >
            <option value="">{t.chooseCategory}</option>
            {Object.entries(SOURCING_CATEGORIES).map(([id, label]) => <option key={id} value={id}>{label[lang]}</option>)}
          </NativeSelect>
        )}
      </FormField>
      <Button type="submit" size="pill" className="justify-self-start">
        {t.continue}
        <ArrowUpRight />
      </Button>
    </form>
  );
}

/** The destination; `onExplore` offers "I'm still exploring" (not for a sourcing request, which needs a destination). */
export function DestinationComposer({ uid, t, onAnswer, onExplore }) {
  return (
    <Composer uid={uid} name="destination" label={t.destinationInput} t={t} onAnswer={onAnswer} input={{ placeholder: t.destinationPlaceholder, maxLength: LIMITS.destination }}>
      {onExplore && <ExploreButton t={t} onExplore={onExplore} />}
    </Composer>
  );
}

/** The volume: an amount the inquiry accepts and its unit (the product's usual one first). */
export function VolumeComposer({ uid, t, lang, unit, units, onAnswer, onExplore, exploreLabel }) {
  const [amount, setAmount] = useState('');
  const [chosen, setChosen] = useState(unit);
  const [error, setError] = useState(false);
  // The unit the selector shows is the unit that is sent: when the offered units change under a chosen one (another page's),
  // the brief's own unit, or the first offered, stands in its place.
  const shown = [chosen, unit].find(id => units.includes(id)) ?? units[0];
  const submit = event => {
    event.preventDefault();
    if (!amount.trim()) return;
    if (isAmount(amount)) onAnswer({ amount: amount.trim(), unit: shown });
    else setError(true);
  };
  const change = value => {
    setAmount(value);
    if (error && isAmount(value)) setError(false);
  };
  const id = fieldId(uid, 'volume');
  return (
    <form className="desk-composer" onSubmit={submit} noValidate>
      <Label htmlFor={id} className="sr-only">{t.volumeInput}</Label>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,13rem)_auto]">
        <Input id={id} inputMode="decimal" autoComplete="off" maxLength={LIMITS['volume.amount']} placeholder={t.volumePlaceholder} value={amount} onChange={e => change(e.target.value)} aria-invalid={error || undefined} aria-describedby={error ? `${id}-error` : undefined} />
        <NativeSelect aria-label={t.unit} value={shown} onChange={e => setChosen(e.target.value)}>
          {units.map(name => <option key={name} value={name}>{VOLUME_UNITS[name][lang]}</option>)}
        </NativeSelect>
        <SendButton label={t.answer} />
      </div>
      {error && <FieldError id={`${id}-error`}>{t.errors.volume}</FieldError>}
      <ExploreButton t={t} onExplore={onExplore} label={exploreLabel} />
    </form>
  );
}

/** The route's next step: Request Quotation for a ready requirement, Discuss with HMV while exploring. */
export function RouteAction({ uid, t, route, onClick }) {
  return (
    <Button id={fieldId(uid, 'decision')} type="button" size="pill" className="self-start" onClick={onClick}>
      {route === 'rfq' ? t.requestQuotation : t.discuss}
      <ArrowUpRight />
    </Button>
  );
}

/**
 * The requirement beside the conversation: product, destination and volume, and who continues with the buyer. On a
 * phone it folds into one line above the conversation. Each known answer can be corrected (`onEdit`, null once the
 * inquiry is sent; `locked` while it is being sent).
 */
export function RequirementPanel({ t, lang, brief, route, open, onOpenChange, onEdit, locked }) {
  const known = summarize(brief, lang);
  const { status, next } = t.route[route];
  return (
    <Collapsible asChild open={open} onOpenChange={onOpenChange}>
      <aside className="desk-panel" aria-label={t.requirement}>
        <CollapsibleTrigger asChild>
          <Button type="button" variant="ghost" className="desk-panel-toggle">
            <span className="desk-label">{t.requirement}</span>
            <span className={`desk-panel-status desk-status-${route}`}>{status}</span>
            <ChevronDown aria-hidden="true" />
          </Button>
        </CollapsibleTrigger>
        <p className="desk-label desk-panel-title">{t.requirement}</p>
        {/* Always in the page: beside the conversation it is shown whatever the state, folded on a phone (80-trade-desk.css). */}
        <CollapsibleContent forceMount className="desk-panel-body">
          <dl className="desk-summary">
            {['product', 'destination', 'volume'].map(key => (
              <div key={key}>
                <dt>{t[key]}</dt>
                <dd>
                  {known[key] || <span className="desk-pending">{t.notYet}</span>}
                  {known[key] && onEdit && (
                    <Button type="button" variant="link" size="text" className="desk-edit gap-0 px-1.5 text-xs" disabled={locked} onClick={() => onEdit(key)}>
                      {t.edit}
                      <span className="sr-only"> {t[key]}</span>
                    </Button>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className={`desk-route desk-status-${route}`}>
            <strong>
              {route === 'rfq' && <Check size={16} aria-hidden="true" />}
              {status}
            </strong>
            <span>{next}</span>
          </div>
        </CollapsibleContent>
      </aside>
    </Collapsible>
  );
}

// The contact fields in the card's order: [name, autocomplete, required]. Email and phone have their own input types.
const CONTACT_FIELDS = [['company', 'organization', true], ['name', 'name', false], ['email', 'email', true], ['phone', 'tel', false]];
const CONTACT_INPUT_TYPE = { email: 'email', phone: 'tel' };

/** The submit button's text for the send status. */
const submitText = (t, status) => {
  if (status === 'sending') return t.sending;
  if (status === 'failed' || status === 'unconfirmed') return t.retry;
  return t.submit;
};

/**
 * The contact card, inline in the conversation once the buyer chose a route: the buyer's details, consent with its
 * privacy notice, the honeypot, and the send state (retry and the email draft after a failure).
 */
export function ContactForm({ uid, lang, t, route, contact, onContactChange, messaging, onMessagingChange, errors, consent, onConsentChange, website, setWebsite, status, errorFor, onSubmit, onMailto }) {
  const sending = status === 'sending';
  return (
    <form className="desk-contact" onSubmit={onSubmit} noValidate aria-labelledby={fieldId(uid, 'contact-title')}>
      <h3 id={fieldId(uid, 'contact-title')} className="desk-label">{t.contactTitle[route]}</h3>
      <div className="desk-contact-grid">
        {CONTACT_FIELDS.map(([name, auto, required]) => {
          const field = `contact.${name}`;
          const id = fieldId(uid, field);
          return (
            <FormField key={name} id={id} label={t[name]} note={required ? t.required : t.optional} error={errorFor(field)}>
              {aria => (
                <Input id={id} type={CONTACT_INPUT_TYPE[name]} autoComplete={auto} required={required} maxLength={LIMITS[field]} value={contact[name]} onChange={e => onContactChange(name, e.target.value)} {...aria} />
              )}
            </FormField>
          );
        })}
      </div>
      <MessagingPreference lang={lang} id={field => fieldId(uid, field)} held={messaging} phone={contact.phone} errors={errors} onChange={onMessagingChange} />
      {/* Honeypot: hidden from people and assistive technology; bots fill it. */}
      <input className="desk-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={e => setWebsite(e.target.value)} />
      <ConsentField id={fieldId(uid, 'consent.contact')} checked={consent} onChange={onConsentChange} error={errorFor('consent.contact')}>
        {t.consent} <a className="desk-privacy font-semibold text-brand underline underline-offset-2" href={lang === 'vi' ? '/vi/privacy' : '/privacy'} target="_blank" rel="noopener">{t.privacy}</a>
      </ConsentField>
      {status === 'failed' && (
        <Alert className="desk-failed">
          <p>{onMailto ? t.failed : t.failedRetry}</p>
          {onMailto && <Button type="button" variant="link" size="text" className="min-h-11 text-sm" onClick={onMailto}>{t.mailto}</Button>}
        </Alert>
      )}
      {status === 'unconfirmed' && (
        <Alert className="desk-failed">
          <p>{t.unconfirmed}</p>
        </Alert>
      )}
      <Button type="submit" size="pill" className="justify-self-start" disabled={sending} aria-busy={sending}>
        {submitText(t, status)}
        <ArrowUpRight />
      </Button>
    </form>
  );
}

/**
 * The accepted inquiry: its reference and who continues. A quotation request also shows the commercial process it
 * enters, with only its first stage reached: nothing later is claimed.
 */
export function SentCard({ t, route, reference, channels, heading, sourcing = false, children }) {
  return (
    <section className="desk-sent">
      <h3 ref={heading} tabIndex={-1}>
        <Check size={20} aria-hidden="true" />
        {t.sentTitle[route]}
      </h3>
      <p className="desk-label">{t.reference}</p>
      <p className="desk-reference-id">{reference}</p>
      <p>{sourcing ? t.sourcingSent : t.sentText[route]}</p>
      {route === 'rfq' && (
        <>
          <p className="desk-label">{t.process}</p>
          <ol className="desk-timeline">
            {t.timeline.map((stage, i) => (
              <li key={stage} aria-current={i === 0 ? 'step' : undefined}>{stage}</li>
            ))}
          </ol>
        </>
      )}
      {channels.length > 0 && (
        <div className="desk-follow-up">
          <p className="desk-note">{t.followUp}</p>
          {channels.map(({ id, href }) => (
            <Button key={id} asChild variant="outline" size="pill" className="justify-between">
              <a href={href} target={id === 'email' ? undefined : '_blank'} rel="noopener noreferrer">
                {t.channels[id]}
                <ArrowUpRight />
              </a>
            </Button>
          ))}
        </div>
      )}
      {children}
    </section>
  );
}
