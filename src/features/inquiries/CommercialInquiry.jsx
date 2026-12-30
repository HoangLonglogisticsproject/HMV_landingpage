'use client';
import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, Mail, RotateCcw } from 'lucide-react';
import { BrandName } from '@/components/common/BrandMark';
import { ConsentField, FormField } from '@/components/common/FormField';
import { H2, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { QueryProvider } from '@/components/common/QueryProvider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { contactPage } from '@/data/contactPage';
import { brandName } from '@/data/ecosystem/architecture';
import { brandMedia } from '@/data/ecosystem/brandMedia';
import { VOLUME_UNITS } from '@/features/trade-desk/rules';
import { inquiryFingerprint } from '@/features/trade-desk/fingerprint';
import { withKey } from '@/features/trade-desk/submission';
import { LIMITS } from '@/features/trade-desk/validation';
import { visitContext } from '@/features/trade-desk/visit';
import { track } from '@/lib/analytics';
import Image from '@/lib/image';
import { Link, useSearchParams } from '@/lib/navigation';
import { own } from '@/lib/own';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { cn } from '@/lib/utils';
import { ChannelAccount, ChannelConsent, ChannelList } from './ContactChannel';
import { CONSENT_VERSION, consentWording } from './consentText';
import { contactSelection, pageBefore } from './contactParams';
import { SERVICES, answersOf, fitQuantity, requestOf, sourceOf, unitsOf, volumeOf } from './contactServices';
import { createInquiryMailto, hasEmailDraft } from './inquiry';
import { CHANNELS, isApp, messagingLine, withMessaging } from './messaging';
import { useInquiryMutation } from './useInquiryMutation';

// The Contact page's inquiry form, on one screen: the service (one per HMV brand), the few questions it needs, the preferred
// channel, the contact, the consents. The questions, the endpoint and the request of each service are contactServices.js's; the
// discipline is the other forms': the server's own validation checked here first, one idempotency key per exact content (an
// exact retry reuses it, whatever was sent for another service since), "received" only after a 201, otherwise the answers kept
// with a retry. What the buyer types carries over to a service opened for the first time, and each service keeps its own answers
// to come back to; it never reaches analytics, and only what is on screen is sent.
const CARD = 'relative flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border bg-white transition-colors sm:flex-row sm:p-1.5 hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:shadow-[inset_0_0_0_1px_var(--brand)]';
const BLANK = {
  product: '', destination: '', quantity: '', unit: '', notes: '', need: '', market: '', origin: '', cargo: '', load: '', category: '', description: '',
  skus: '', monthlyKg: '', cargoOrigin: '', cargoDestination: '', frequency: '', company: '', email: '',
  preference: '', phone: '', accounts: {}, consent: false, messagingConsent: false, website: '',
};

/** What the same page in the other language is given of the answers: the known fields, each of its own kind, and no consent. */
const fromHandoff = saved => Object.fromEntries(Object.entries(BLANK).map(([name, blank]) => {
  if (name === 'accounts') return [name, Object.fromEntries(Object.entries(saved.accounts ?? {}).filter(([id, account]) => own(CHANNELS, id) && typeof account === 'string'))];
  return [name, typeof blank === 'string' && typeof saved[name] === 'string' ? saved[name] : blank];
}));

const consentOf = (lang, id) => consentWording(CONSENT_VERSION, { locale: lang, service: SERVICES[id].service }).processingText;

// The company is optional on this form only; the endpoints require one, so a request without it says so in its place, for Sales to ask.
const NO_COMPANY = 'Not provided';

/** The contact and the consents of the request: only the account of the channel on screen, once, where that channel puts it. */
function personOf(v) {
  const account = CHANNELS[v.preference]?.account === 'id' ? (v.accounts[v.preference] ?? '') : v.phone;
  const contact = { company: v.company.trim() || NO_COMPANY, email: v.email, name: '', phone: v.preference ? '' : v.phone };
  return withMessaging(contact, v.consent, { preference: v.preference, messaging: account, consent: v.messagingConsent });
}

/** The endpoint's own words for a delivery that stored nothing (next/inquiry/http.js). */
const NOT_STORED = new Set(['failed', 'unavailable']);
/**
 * Whether the inquiry may have been stored although it was not accepted: no usable answer, or any server error in which the endpoint
 * does not itself say that nothing was (`unconfirmed`, or a gateway's 502 or 503 with an empty, HTML or malformed body). Only a
 * retry with the same key is safe then.
 */
const maybeStored = ({ status = 0, code }) => status < 400 || (status >= 500 && !NOT_STORED.has(code));

/** The service cards: a photograph, the brand and what it takes. */
function Services({ c, uid, value, onChange }) {
  return (
    <RadioGroup value={value} onValueChange={onChange} aria-labelledby={`${uid}-services`} className="grid-cols-2 gap-2.5 sm:gap-3">
      <h3 id={`${uid}-services`} className={cn(H3, 'col-span-full')}>{c.servicesLabel}</h3>
      {Object.entries(SERVICES).map(([id, { brand }]) => {
        const photo = brandMedia[brand];
        return (
          <label key={id} data-brand={brand} className={CARD}>
            <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="(max-width: 640px) 45vw, 150px" quality={50} className="h-16 w-full object-cover sm:h-auto sm:min-h-24 sm:w-16 sm:shrink-0 sm:rounded-lg" style={{ objectPosition: photo.position }} />
            <span className="grid flex-1 content-start gap-1 p-2.5 sm:py-2 sm:pr-2 sm:pl-3">
              <span className="pr-6 text-sm leading-snug font-bold"><BrandName name={brandName(brand)} /></span>
              <span className="text-xs leading-snug text-ink-muted">{c.services[id].text}</span>
            </span>
            <RadioGroupItem value={id} className="absolute top-2 right-2 shadow-sm" />
          </label>
        );
      })}
    </RadioGroup>
  );
}

/** A question's control by its `kind`; a quantity is an amount and its unit. */
function Control({ question, lang, c, service, values, onChange, ...props }) {
  const { name, kind, options, inputMode, maxLength, required } = question;
  const shared = { ...props, name, value: values[name], maxLength, 'aria-required': required, onChange: e => onChange(name, e.target.value) };
  if (kind === 'select') {
    return (
      <NativeSelect {...shared}>
        <option value="" disabled>{c.choose}</option>
        {options(lang).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </NativeSelect>
    );
  }
  if (kind === 'area') return <Textarea rows={3} placeholder={c.hints[name]} {...shared} />;
  if (kind !== 'quantity') return <Input inputMode={inputMode} autoComplete="off" placeholder={c.hints[name]} {...shared} />;
  return (
    <div className="grid grid-cols-2 gap-3">
      <Input autoComplete="off" placeholder={c.hints[name]} {...shared} inputMode="decimal" maxLength={LIMITS['volume.amount']} />
      <NativeSelect aria-label={c.unit} value={volumeOf(service, values).unit} onChange={e => onChange('unit', e.target.value)}>
        {unitsOf(service, values).map(unit => <option key={unit} value={unit}>{VOLUME_UNITS[unit][lang]}</option>)}
      </NativeSelect>
    </div>
  );
}

/** What an inquiry asks and for whom, to tell it from another one: without its consents, which are ticked again. */
const askedOf = (service, values) => inquiryFingerprint({ ...requestOf(service, values), contact: personOf(values).contact });

/**
 * Where the answers on screen stand. `unsure`: the inquiries that may be stored, with their answers.
 * 'unconfirmed': these answers are one of them; 'failed': the last send was refused; 'changed': neither, but an earlier one of this
 * service may be stored. `earlier`: that one, whenever the answers are not its own any more, so that sending them is a new request.
 */
function outcomeOf(service, values, unsure, failed) {
  const own = unsure.filter(u => u.service === service);
  const asked = own.length ? askedOf(service, values) : '';
  if (own.some(u => u.asked === asked)) return { failure: 'unconfirmed' };
  const earlier = own.at(-1);
  if (failed) return { failure: 'failed', earlier };
  return { failure: earlier ? 'changed' : null, earlier };
}

/**
 * Why it was not sent and the ways on: the button below, and the answers of an earlier request that may be stored or, without one,
 * an email the buyer writes (with one it could make a second lead).
 */
function Failure({ c, failure, onMailto, onRestore }) {
  const [Icon, label, act] = onRestore ? [RotateCcw, c.restore, onRestore] : [Mail, c.email, onMailto];
  return (
    <Alert>
      <p>{c[failure]}</p>
      {onRestore && failure !== 'changed' && <p>{c.changed}</p>}
      {act && (
        <Button type="button" variant="link" size="text" className="min-h-8 text-sm" onClick={act}>
          <Icon aria-hidden="true" />
          {label}
        </Button>
      )}
    </Alert>
  );
}

function Sent({ c, reference, onAnother }) {
  const heading = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="grid justify-items-start gap-3 p-6 sm:p-10">
      <span className="grid size-11 place-items-center rounded-full bg-(--farm-green-ink) text-white" aria-hidden="true"><Check /></span>
      <h2 ref={heading} tabIndex={-1} className={cn(H2, 'outline-none')}>{c.sent.title}</h2>
      <p className={TEXT}>{c.sent.text}</p>
      <p className="text-[15px] text-ink">{c.sent.reference}: <strong className="font-mono font-bold tracking-wide">{reference}</strong></p>
      <Button type="button" variant="link" size="text" className="min-h-11" onClick={onAnother}>{c.sent.another}</Button>
    </div>
  );
}

function InquiryForm({ lang, initial }) {
  const c = contactPage[lang].form;
  const uid = useId();
  const id = field => `${uid}-${field}`;
  const form = useRef(/** @type {HTMLFormElement | null} */ (null));
  // The inquiries sent and not accepted yet, by their content: each keeps its idempotency key.
  const pending = useRef(/** @type {Map<string, { fingerprint: string, key: string }>} */ (new Map()));
  // The answers of the services left, to come back to.
  const left = useRef({});
  // The first field with an error takes the focus once the form shows it (a disabled field takes none).
  const refocus = useRef(false);
  const [service, setService] = useState(initial.lane);
  const [values, setValues] = useState({ ...BLANK, product: initial.product ?? '', need: initial.need ?? '', market: initial.market ?? '' });
  const [phonePossible, setPhonePossible] = useState(true);
  const [errors, setErrors] = useState(/** @type {string[]} */ ([]));
  // By service: whether its last send was refused. Then the inquiries that may be stored.
  const [failures, setFailures] = useState(/** @type {Record<string, boolean>} */ ({}));
  const [unsure, setUnsure] = useState(/** @type {{ service: string, asked: string, values: any }[]} */ ([]));
  const [restored, setRestored] = useState(0);
  const [dropped, setDropped] = useState(/** @type {{ amount: string, unit: string } | null} */ (null));
  const { failure, earlier } = outcomeOf(service, values, unsure, failures[service]);
  const setFailed = next => setFailures(all => ({ ...all, [service]: next }));
  const { endpoint, validate, questions, lead, draft } = SERVICES[service];
  const inquiry = useInquiryMutation(endpoint);
  const sending = inquiry.isPending;

  useEffect(() => {
    if (!refocus.current || sending) return;
    refocus.current = false;
    /** @type {HTMLElement | null | undefined} */ (form.current?.querySelector('[data-field][aria-invalid="true"]'))?.focus();
  });

  // Not after an inquiry that may be stored: its key stays with this page, so the other language would make a second one of it.
  useLanguageHandoff('hmv:contact', unsure.length ? null : { service, values }, saved => {
    if (!own(SERVICES, saved.service)) return;
    setValues(fromHandoff(saved.values));
    setService(saved.service);
  });

  const set = changed => setValues(v => ({ ...v, ...changed }));
  const settle = (...fields) => setErrors(list => list.filter(f => !fields.includes(f)));
  /** Shows the answers with a quantity that is still what the buyer meant. */
  const fit = (id, next) => {
    const fitted = fitQuantity(id, next);
    setValues(fitted.values);
    setDropped(fitted.dropped);
  };
  const answer = (name, value) => {
    if (name === 'product') fit(service, { ...values, product: value });
    // The unit on screen is the unit of what is typed.
    else if (name === 'quantity') set({ quantity: value, unit: volumeOf(service, values).unit });
    else set({ [name]: value });
    if (name === 'quantity') setDropped(null);
    const question = questions.find(q => q.name === name);
    settle(question?.at ?? name);
  };

  // Consent is to the words beside the box: a service whose sentence differs asks again. An app's is for one inquiry: always again.
  const choose = next => {
    const consent = values.consent && consentOf(lang, next) === consentOf(lang, service);
    left.current[service] = answersOf(service, values);
    fit(next, { ...values, ...left.current[next], consent, messagingConsent: false });
    setService(next);
    setErrors([]);
  };
  // As is the consent to an app, which names it.
  const prefer = preference => {
    set({ preference, messagingConsent: false });
    settle('contact.messaging', 'contact.phone', 'consent.messaging');
  };

  /** Shows the errors of the fields on screen; false when none of them is. */
  const showErrors = found => {
    const own = found.filter(f => form.current?.querySelector(`[data-field="${f}"]`));
    setErrors(own);
    refocus.current = own.length > 0;
    return refocus.current;
  };

  /** What the server would refuse, a question this form needs answered, and a phone number no line of its country can have. */
  const phoneField = isApp(values.preference) ? 'contact.messaging' : 'contact.phone';
  const phoneWrong = CHANNELS[values.preference]?.account !== 'id' && values.preference !== 'email' && !phonePossible;
  const errorsOf = request => {
    const check = validate(request);
    const missing = questions.filter(q => q.required && !values[q.name].trim()).map(q => q.at ?? q.name);
    return [...(check.ok ? [] : check.errors), ...missing, ...(phoneWrong ? [phoneField] : [])];
  };

  const refuse = (error, fingerprint) => {
    // 409: this key was used for other content; the next attempt takes a new one.
    if (error.status === 409) pending.current.delete(fingerprint);
    if (error.status === 400 && showErrors(error.fields)) return;
    // Once it may be stored it stays so, whatever a later attempt is answered: a retry (same key) is safe, an email could make a second lead.
    const asked = askedOf(service, values);
    if (unsure.some(u => u.asked === asked)) return;
    if (maybeStored(error)) setUnsure(list => [...list, { service, asked, values }]);
    else setFailed(true);
  };

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const content = { locale: lang, ...requestOf(service, values, initial.from), ...personOf(values), context: visitContext(), website: values.website };
    const { inquiry: request, fingerprint } = withKey(content, pending.current.get(inquiryFingerprint(content)) ?? null);
    const found = errorsOf(request);
    if (found.length) {
      if (!showErrors(found)) setFailed(true);
      return;
    }
    pending.current.set(fingerprint, { fingerprint, key: request.idempotencyKey });
    setErrors([]);
    setFailed(false);
    try {
      const { test } = await inquiry.mutateAsync(request);
      pending.current.delete(fingerprint);
      setUnsure(list => list.filter(u => u.service !== service || u.asked !== askedOf(service, values)));
      // A TEST submission (a test session or a Preview deployment: the server says so) is not a lead.
      if (!test) track('generate_lead', { ...lead(values), locale: lang, source: sourceOf(service, initial.from) });
    } catch (error) {
      refuse(error, fingerprint);
    }
  }

  // The fallback when the endpoint cannot take the inquiry: the same answers as an email draft.
  const mailto = () => {
    const { contact } = personOf(values);
    const { requirements = [], ...asked } = draft(values);
    const url = createInquiryMailto({ ...contact, ...asked, requirements: [...requirements, ['Phone', contact.phone], ['Preferred contact', messagingLine({ messaging: '', ...contact })]] });
    if (url) window.location.assign(url);
  };

  // The answers as they were sent, for the exact retry; the consents stay as they are now.
  const restore = () => {
    const { preference } = earlier.values;
    setValues({ ...earlier.values, consent: values.consent, messagingConsent: values.messagingConsent && preference === values.preference });
    setPhonePossible(true);
    setDropped(null);
    setErrors([]);
    setRestored(n => n + 1);
  };

  // The other services keep their answers, and an inquiry of theirs not confirmed yet its key.
  const another = () => {
    delete left.current[service];
    setValues(BLANK);
    setPhonePossible(true);
    inquiry.reset();
  };

  if (inquiry.isSuccess) return <Sent c={c} reference={inquiry.data.reference} onAnother={another} />;

  const error = (field, name) => (errors.includes(field) ? c.errors[name] : null);
  const contactField = (name, { optional, ...props }) => (
    <FormField id={id(name)} label={c.labels[name]} note={optional ? `(${c.optional})` : undefined} error={error(`contact.${name}`, name)}>
      {aria => <Input id={id(name)} name={name} data-field={`contact.${name}`} aria-required={!optional || undefined} value={values[name]} maxLength={LIMITS[`contact.${name}`]} onChange={e => { set({ [name]: e.target.value }); settle(`contact.${name}`); }} {...props} {...aria} />}
    </FormField>
  );
  const { note, link, title = c.title, submit: submitLabel = c.submit } = c.services[service];
  // A product taken from the page before is said to be, until the buyer chooses another.
  const noteOf = ({ name, required }) => {
    if (name === 'product' && initial.fromPage && values.product === initial.product) return `(${c.fromPage})`;
    return required ? undefined : `(${c.optional})`;
  };
  return (
    <form ref={form} noValidate onSubmit={submit} aria-label={title}>
      <fieldset disabled={sending} className="m-0 grid min-w-0 border-0 p-0 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-6 p-4 sm:p-7">
          <div className="grid gap-1">
            <h2 className={H2}>{title}</h2>
            <p className={TEXT}>{c.lead}</p>
          </div>
          <Services c={c} uid={uid} value={service} onChange={choose} />
          <div className="grid gap-3">
            <h3 className={H3}>{c.requirements}</h3>
            {note && <p className="text-[13px] leading-relaxed text-ink-muted">{note}</p>}
            <div className="grid gap-4 sm:grid-cols-2">
              {questions.map(question => {
                const { name, at = name, wide } = question;
                return (
                  <FormField key={`${service}-${name}`} id={id(name)} label={c.labels[name]} note={noteOf(question)} error={error(at, name)} className={wide ? 'sm:col-span-2' : undefined}>
                    {aria => <Control question={question} lang={lang} c={c} service={service} values={values} onChange={answer} id={id(name)} data-field={at} {...aria} />}
                  </FormField>
                );
              })}
            </div>
            {dropped && <Alert><p>{c.quantityAgain.replace('{quantity}', `${dropped.amount} ${VOLUME_UNITS[dropped.unit][lang]}`)}</p></Alert>}
            {link && <p><Link to={link.to} className={cn(TEXT_LINK, 'text-left text-[13px] whitespace-normal')}>{link.label}</Link></p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-[3fr_2fr]">
            {contactField('email', { type: 'email', autoComplete: 'email' })}
            {contactField('company', { autoComplete: 'organization', optional: true })}
          </div>
        </div>
        <div className="grid min-w-0 content-start gap-6 border-t border-border/70 p-4 sm:p-7 lg:border-t-0 lg:border-l">
          <ChannelList lang={lang} c={c} preference={values.preference} onChange={prefer} />
          <div className="grid gap-3">
            <h3 className={H3}>{c.contact}</h3>
            <ChannelAccount
              key={restored}
              lang={lang}
              c={c}
              id={id}
              preference={values.preference}
              phone={values.phone}
              account={values.accounts[values.preference] ?? ''}
              errors={errors}
              onPhone={(phone, possible) => {
                set({ phone });
                setPhonePossible(possible);
                settle('contact.phone', 'contact.messaging');
              }}
              onAccount={account => {
                set({ accounts: { ...values.accounts, [values.preference]: account } });
                settle('contact.messaging');
              }}
            />
          </div>
          <div className="grid gap-1">
            <ChannelConsent
              lang={lang}
              id={id}
              preference={values.preference}
              checked={values.messagingConsent}
              errors={errors}
              onChange={messagingConsent => {
                set({ messagingConsent });
                settle('consent.messaging');
              }}
            />
            <ConsentField
              id={id('consent')}
              data-field="consent.contact"
              checked={values.consent}
              onChange={consent => {
                set({ consent });
                settle('consent.contact');
              }}
              error={error('consent.contact', 'consent')}
            >
              {consentOf(lang, service)}{' '}
              <a className="font-semibold text-brand underline underline-offset-2" href={lang === 'vi' ? '/vi/privacy' : '/privacy'} target="_blank" rel="noopener">{c.privacy}</a>
            </ConsentField>
          </div>
          {/* A field hidden from people: filled in, the request is accepted and never delivered. */}
          <input className="desk-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={values.website} onChange={e => set({ website: e.target.value })} />
          {failure && !sending && <Failure c={c} failure={failure} onMailto={failure === 'failed' && draft && hasEmailDraft() ? mailto : undefined} onRestore={earlier && restore} />}
          <Button type="submit" size="pill" className="w-full" aria-busy={sending}>
            {sending ? c.sending : (failure && failure !== 'changed' && c.retry) || submitLabel}
            <ArrowRight aria-hidden="true" />
          </Button>
        </div>
      </fieldset>
    </form>
  );
}

/**
 * Reads the URL (`?product=`, `?service=`, with `&need=`, `&market=` and `&from=` for freight), or else the page before, when the form
 * mounts; it needs the client's search params. A link to this page with another selection is a new request and starts the form again.
 */
function InquiryFromUrl({ lang }) {
  const [before] = useState(pageBefore);
  const initial = contactSelection(useSearchParams(), before);
  return <InquiryForm key={[initial.lane, initial.product, initial.need, initial.market].join(':')} lang={lang} initial={initial} />;
}

/** Render inside the page; the fallback of a prerendered page is the agricultural service, which the URL then refines. */
export function CommercialInquiry({ lang }) {
  return (
    <QueryProvider>
      <Suspense fallback={<InquiryForm lang={lang} initial={{ lane: 'agriculture', product: undefined }} />}>
        <InquiryFromUrl lang={lang} />
      </Suspense>
    </QueryProvider>
  );
}
