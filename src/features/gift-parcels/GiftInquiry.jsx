'use client';
import { useContext, useEffect, useEffectEvent, useImperativeHandle, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronDown, CircleCheck } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { QueryProvider } from '@/components/common/QueryProvider';
import { CARD, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { DESTINATION_IDS, OTHER, isDestination } from '@/data/logistics/destinations';
import { quotePath } from '@/data/logistics/freight';
import { requestWords } from '@/data/logistics/giftCampaign';
import { SEASON } from '@/data/logistics/giftSeason';
import { CONSENT_VERSION } from '@/features/inquiries/consentText';
import { IntakeAnswer, PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { formMode, useIntake } from '@/features/inquiries/useIntake';
import { visitContext } from '@/features/trade-desk/visit';
import { track, trackLead } from '@/lib/analytics';
import { Link, useRefresh, useSearchParams } from '@/lib/navigation';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { cn } from '@/lib/utils';
import { keepCountry } from './chosenCountry';
import { ChosenDestination } from './chosenDestination';
import { DestinationPicker } from './DestinationPicker';
import { DestinationState } from './DestinationState';
import { serverNow } from './clock';
import { GIFT_SERVICE, giftLead } from './contract';
import { GIFT_KINDS, REQUEST_LIMITS, SHORT, isRefusedKind, requestRecord, validateRequest } from './request';
import { ASKS, ROLES } from './rules';
import { requestOf, seasonAt } from './season';

const CHANNELS = ['phone', 'zalo', 'whatsapp', 'email'];
const EMPTY = { to: '', place: '', role: '', kinds: [], items: '', kg: '', origin: '', zip: '', ask: 'quote', name: '', channel: '', reach: '', consent: false, messaging: false };
const domId = field => `inquiry-${field}`;
/** The control to correct for each code of request.js, in the order of the form. */
const CONTROL = {
  to: 'to', laneNotOpen: 'to', place: 'place', placeListed: 'place', role: 'role', kinds: 'kinds', outOfScope: 'kinds', kg: 'kg', 'contact.name': 'name', channel: 'channel',
  'contact.reach': 'reach', 'contact.email': 'reach', 'contact.phone': 'reach', 'contact.messaging': 'reach', 'consent.contact': 'consent', 'consent.messaging': 'messaging',
};
const ORDER = Object.keys(CONTROL);
/** The country and the role in the page's address, as a link to it says them, so that they stand when the visitor comes back to the page. */
function keepInAddress({ to, role }) {
  const url = new URL(location.href);
  if (to) url.searchParams.set('to', to.toLowerCase());
  if (role) url.searchParams.set('as', role);
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}
const PILL = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-white px-3.5 py-2 max-[359px]:gap-1.5 max-[359px]:px-2.5 text-[15px] leading-snug text-ink transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:text-navy';

/** What the form holds, as the request the server takes (request.js). */
const requestFrom = ({ name, channel, reach, consent, messaging, ...form }, { lang, from }) => {
  const app = channel === 'zalo' || channel === 'whatsapp';
  return {
    form: SHORT, ...form, from, service: GIFT_SERVICE.id, locale: lang,
    contact: { name, ...(channel === 'email' ? { email: reach } : { phone: reach }), ...(app && { preference: channel, messaging: reach }) },
    consent: { contact: consent, version: CONSENT_VERSION, ...(app && { messaging }) },
    context: visitContext(),
  };
};

/** A few options as pills, one of them chosen. */
function OneOf({ field, legend, options, value, error, onChange, className }) {
  return (
    <div className="grid gap-2">
      <p id={domId(`${field}-legend`)} className="text-sm font-semibold text-ink">{legend}</p>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={domId(`${field}-legend`)} className={cn('gap-2', className)}>
        {options.map(([id, label], i) => (
          <label key={id} className={PILL}>
            <RadioGroupItem value={id} id={i === 0 ? domId(field) : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? domId(`${field}-error`) : undefined} />
            {label}
          </label>
        ))}
      </RadioGroup>
      {error && <FieldError id={domId(`${field}-error`)}>{error}</FieldError>}
    </div>
  );
}

/** What the gift is: any of the groups; the one the chosen destination does not take says so at once. */
function Kinds({ c, value, to, error, onChange }) {
  const refused = value.some(kind => isRefusedKind(kind, to));
  return (
    <fieldset className="grid min-w-0 gap-2" aria-describedby={error || refused ? domId('kinds-error') : undefined}>
      <legend className="float-left text-sm font-semibold text-ink">{c.kinds} <span className="font-normal text-ink-muted">{c.kindsNote}</span></legend>
      <div className="clear-both flex flex-wrap gap-2 pt-2">
        {GIFT_KINDS.map((kind, i) => (
          <label key={kind} className={PILL}>
            <Checkbox id={i === 0 ? domId('kinds') : undefined} checked={value.includes(kind)} aria-invalid={error ? true : undefined} onCheckedChange={on => onChange(GIFT_KINDS.filter(id => (id === kind ? on === true : value.includes(id))))} />
            {c.kind[kind]}
          </label>
        ))}
      </div>
      {(error || refused) && <FieldError id={domId('kinds-error')}>{refused ? c.animalUS : error}</FieldError>}
      <p className="text-[13px] text-ink-muted">{c.excluded}</p>
    </fieldset>
  );
}

function Sent({ c, lang, sent, heading, onAgain }) {
  return (
    <section data-sent className={cn(CARD, 'grid gap-4 border-brand/40 p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-7')}>
      <h3 ref={heading} tabIndex={-1} className={cn(H3, 'flex items-start gap-2.5 text-[21px] outline-none')}>
        <CircleCheck className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden="true" />
        {c.sent.title}
      </h3>
      <IntakeAnswer lang={lang} result={sent} maybeStored={false} />
      <p className={TEXT}>{c.sent.reference}</p>
      <p className={TEXT}>{c.sent.wait}</p>
      <Button type="button" variant="outline" size="pill" className="justify-self-start" onClick={onAgain}>{c.sent.another}</Button>
    </section>
  );
}

/** The channels that need a consent of their own. */
const APPS = { zalo: 'Zalo', whatsapp: 'WhatsApp' };

/**
 * The short request: where to, what, and how to answer, on one screen; the rest can be added by who knows it. `state`: what HMV says of each
 * destination now, asked for again with the page (GiftCheck.jsx keeps it up); `hint`: what the visitor's link says (`route`, `role`, `from`),
 * chosen for them here, where it is seen and can be changed. `intake`: HMV takes requests; `trial`: a review copy, where sending is simulated
 * by the same rules and shows what HMV would record. Otherwise the way to the Contact page.
 */
export const GiftInquiry = props => <QueryProvider><InquiryForm {...props} /></QueryProvider>;

function InquiryForm({ lang, now, live, lanes, hint, trial, intake }) {
  const c = requestWords(lang);
  const state = seasonAt(now, { lanes });
  // The address before the page: reached with Back, the page is the one first made, and the address says what was chosen since.
  const address = useSearchParams();
  const inAddress = (name, known) => known.find(id => id.toLowerCase() === address.get(name)?.toLowerCase());
  const [form, setForm] = useState({ ...EMPTY, to: inAddress('to', [...DESTINATION_IDS, OTHER]) ?? hint.route, role: inAddress('as', ROLES) ?? hint.role, ask: hint.ask || EMPTY.ask });
  const [errors, setErrors] = useState([]);
  const [sent, setSent] = useState(null);
  const [rows, setRows] = useState(null);
  const heading = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const started = useRef(false);
  const refresh = useRefresh();
  const real = useIntake('/api/gift-parcel');

  // The consents are given to the words on the screen: never carried over.
  useLanguageHandoff('hmv_gift_request', form, saved => {
    const text = (field, limit) => (typeof saved[field] === 'string' ? saved[field].slice(0, limit) : '');
    setForm({
      ...EMPTY, ...Object.fromEntries(Object.entries({ ...REQUEST_LIMITS, name: 100, reach: 254 }).map(([field, limit]) => [field, text(field, limit)])),
      to: saved.to === OTHER || isDestination(saved.to) ? saved.to : '', role: ROLES.includes(saved.role) ? saved.role : '', ask: ASKS.includes(saved.ask) ? saved.ask : EMPTY.ask,
      channel: CHANNELS.includes(saved.channel) ? saved.channel : '', kinds: GIFT_KINDS.filter(kind => Array.isArray(saved.kinds) && saved.kinds.includes(kind)),
    });
  });

  // The server refused what the page still offers: a lane has changed since the page was made.
  const { failure } = real.result ?? {};
  const stale = useEffectEvent(refresh);
  useEffect(() => {
    if (failure === 'invalid' || failure === 'unavailable') stale();
  }, [failure]);

  const change = patch => {
    keepInAddress(patch);
    if (!started.current) track('form_start', { product: GIFT_SERVICE.id, locale: lang });
    started.current = true;
    setForm(held => ({ ...held, ...patch }));
    const touched = new Set(Object.keys(patch));
    setErrors(held => held.filter(code => !touched.has(CONTROL[code])));
    setRows(null);
    real.clear();
  };
  const choose = (to, source) => {
    change({ to });
    keepCountry(to);
    track('destination_select', { destination: to.toLowerCase(), source, locale: lang });
  };
  const app = APPS[form.channel];
  const kind = form.to && requestOf(state, form.to);
  const wrong = new Set([...errors, ...(real.result?.fields ?? [])]);
  const message = control => {
    const code = ORDER.find(id => CONTROL[id] === control && wrong.has(id));
    if (!code) return undefined;
    if (control === 'reach') return c.errors[form.channel === 'email' ? 'contact.email' : 'contact.phone'];
    return c.errors[code] ?? c.errors.kinds;
  };

  const send = async event => {
    event.preventDefault();
    if (real.sending) return;
    const draft = requestFrom(form, { lang, from: hint.from });
    const at = live ? serverNow() : now;
    const answer = validateRequest({ ...draft, idempotencyKey: 'checked-on-the-device' }, at, { lanes });
    const found = [...(answer.ok ? [] : answer.errors), ...(form.channel ? [] : ['channel'])];
    flushSync(() => {
      setRows(null);
      setErrors(found);
    });
    if (found.length) {
      document.getElementById(domId(CONTROL[ORDER.find(code => found.includes(code))]))?.focus();
      return;
    }
    if (!intake) {
      const record = requestRecord(answer.value, { reference: 'TEST-0001', createdAt: new Date(at).toISOString(), recordType: 'TEST' });
      const lead = giftLead(record);
      setRows([['Lead Group', lead.leadGroup], ['Brand', lead.brand], ['Inquiry Type', lead.inquiryType], ['Destination', `${record.destination} (${record.facts.destination})`], ['Requester Role', record.facts.role], ['Campaign', record.facts.campaign],
        ['CTA Source', record.source.cta], ['UTM', Object.values(record.source.utm).filter(Boolean).join(' / ') || '-'], ['Notes', record.notes], ['Record Type', record.recordType]]);
      return;
    }
    const accepted = await real.send(draft);
    if (!accepted) return;
    trackLead(accepted, { product: GIFT_SERVICE.id, locale: lang, route: kind === 'check' ? 'gift_route' : 'gift_request', category: kind === 'check' ? 'route' : form.ask, destination: form.to.toLowerCase(), role: form.role, campaign: state.event ? SEASON.code.toLowerCase() : 'regular' });
    flushSync(() => setSent(accepted));
    heading.current?.focus();
  };
  const again = () => {
    setSent(null);
    real.clear();
    started.current = false;
    // Another parcel of the same person: who they are stays, what is in it does not.
    setForm(held => ({ ...held, kinds: [], items: '', kg: '', consent: false, messaging: false }));
  };

  // A country chosen on a card of the page (ExpressDestinations.jsx): the same as here, and the next question takes the focus.
  useImperativeHandle(useContext(ChosenDestination), () => to => {
    if (sent) again();
    if (to) choose(to, 'express_grid');
    requestAnimationFrame(() => {
      document.getElementById('request')?.scrollIntoView();
      document.getElementById(domId(to ? 'role' : 'to'))?.focus({ preventScroll: true });
    });
  });

  if (sent) return <Sent c={c} lang={lang} sent={sent} heading={heading} onAgain={again} />;
  const asked = kind === 'check' ? 'check' : form.ask;
  const label = intake ? c.send[asked] : c.simulate;
  const input = (field, label, props) => (
    <FormField id={domId(field)} label={label} error={message(field)}>
      {aria => <Input id={domId(field)} value={form[field]} maxLength={REQUEST_LIMITS[field]} onChange={event => change({ [field]: event.target.value })} {...props} {...aria} />}
    </FormField>
  );
  return (
    <form noValidate onSubmit={send} data-request-form={formMode(intake, trial)} className={cn(CARD, 'grid gap-6 p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-7')}>
      <div className="grid gap-4">
        <FormField id={domId('to')} label={c.to} error={message('to')}>
          {aria => <DestinationPicker id={domId('to')} lang={lang} value={form.to} onChange={to => to !== form.to && choose(to, 'gift_page')} {...aria} />}
        </FormField>
        {form.to && <DestinationState state={state} id={form.to} lang={lang} className={cn('-mt-1 rounded-lg px-3.5 py-2.5 text-[14.5px] leading-snug', kind ? 'bg-sky text-navy' : 'bg-amber-50 font-semibold text-amber-900')} />}
        {form.to === OTHER && input('place', c.place)}
      </div>
      {kind === 'lane' && <OneOf field="ask" legend={c.ask} options={['quote', 'advice'].map(id => [id, c.asks[id]])} value={form.ask} onChange={ask => change({ ask })} className="grid-cols-2" />}
      <OneOf field="role" legend={c.role} options={ROLES.map(id => [id, c.roles[id]])} value={form.role} error={message('role')} onChange={role => change({ role })} className="sm:grid-cols-2" />
      <Kinds c={c} value={form.kinds} to={form.to} error={message('kinds')} onChange={kinds => change({ kinds })} />
      <details className="group rounded-xl border border-border px-4 open:pb-4">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-brand [&::-webkit-details-marker]:hidden">{c.more}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
        <div className="grid gap-4 pt-1 sm:grid-cols-2">
          <FormField id={domId('items')} label={c.items} className="sm:col-span-2">
            {() => <Textarea id={domId('items')} rows={2} value={form.items} maxLength={REQUEST_LIMITS.items} placeholder={c.itemsHint} onChange={event => change({ items: event.target.value })} />}
          </FormField>
          {input('kg', c.kg, { inputMode: 'decimal' })}
          {input('zip', c.zip, { spellCheck: false, autoComplete: 'off' })}
          {input('origin', c.origin)}
          <p className="text-[13px] text-ink-muted sm:col-span-2">{c.recipient}</p>
        </div>
      </details>
      <div className="grid gap-5 border-t border-border pt-5">
        {input('name', c.name, { autoComplete: 'name', maxLength: 100 })}
        <OneOf field="channel" legend={c.channel} options={CHANNELS.map(id => [id, c.channels[id]])} value={form.channel} error={message('channel')} onChange={channel => change({ channel, messaging: false, ...((channel === 'email') !== (form.channel === 'email') && { reach: '' }) })} className="grid-cols-2 sm:grid-cols-4" />
        {form.channel && input('reach', c.reach[form.channel === 'email' ? 'email' : 'phone'], form.channel === 'email' ? { type: 'email', autoComplete: 'email', maxLength: 254 } : { type: 'tel', autoComplete: 'tel', maxLength: 40, placeholder: '+84…' })}
        <div>
          <ConsentField id={domId('consent')} checked={form.consent} onChange={consent => change({ consent })} error={message('consent')}>{c.consent} <PrivacyLink lang={lang} /></ConsentField>
          {app && <ConsentField id={domId('messaging')} checked={form.messaging} onChange={messaging => change({ messaging })} error={message('messaging')}>{c.messaging(app)}</ConsentField>}
        </div>
      </div>
      <div className="grid gap-3">
        {(intake || trial)
          ? <Button type="submit" size="pill" disabled={real.sending} className="justify-self-start max-sm:w-full">{real.sending ? c.sending : label}</Button>
          : <p className="text-[15px] font-semibold text-navy">{c.off} <Link to={quotePath({ need: 'unsure' })} className={TEXT_LINK}>{c.offLink}</Link></p>}
        <p className="text-[13px] leading-relaxed text-ink-muted">{c.notBooking}</p>
        <IntakeAnswer lang={lang} result={real.result} maybeStored={real.maybeStored} />
        {rows && (
          <output data-simulated className="grid gap-2 rounded-xl border border-dashed border-amber-400 p-4 text-sm">
            <strong className="text-navy">{c.simulated}</strong>
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">{rows.map(([label, value]) => [<dt key={label} className="text-ink-muted">{label}</dt>, <dd key={`${label}-value`} className="break-words text-ink">{value}</dd>])}</dl>
          </output>
        )}
      </div>
    </form>
  );
}
