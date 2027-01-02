'use client';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ConsentField, FormField } from '@/components/common/FormField';
import { QueryProvider } from '@/components/common/QueryProvider';
import { CARD, H2, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { quotePath } from '@/data/logistics/freight';
import { statusCopy } from '@/data/logistics/parcelStatus';
import { CONSENT_VERSION } from '@/features/inquiries/consentText';
import { IntakeAnswer, PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { formMode, useIntake } from '@/features/inquiries/useIntake';
import { visitContext } from '@/features/trade-desk/visit';
import { track } from '@/lib/analytics';
import { Link } from '@/lib/navigation';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { cn } from '@/lib/utils';
import { STATUS_LIMITS, STATUS_SERVICE, isInquiryReference, isRegistrationCode, validateStatus } from './contract';

const LIMITS = { ...STATUS_LIMITS, name: 100, phone: 40, email: 254 };
const EMPTY = { code: '', detail: '', name: '', phone: '', email: '', consent: false };
const CONTROL = { code: 'code', 'contact.name': 'name', 'contact.reach': 'phone', 'contact.phone': 'phone', 'contact.email': 'email', 'consent.contact': 'consent' };
const ORDER = Object.keys(CONTROL);
const domId = field => `status-${field}`;

/** Asking HMV where a parcel is. `intake`: HMV takes these questions here; `trial`: a review copy, where sending is only simulated. */
export const StatusRequest = props => <QueryProvider><StatusForm {...props} /></QueryProvider>;

function StatusForm({ lang, intake, trial }) {
  const c = statusCopy(lang).form;
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState([]);
  const [sent, setSent] = useState(null);
  const [tried, setTried] = useState(false);
  const heading = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const real = useIntake('/api/parcel-status');
  useLanguageHandoff('hmv_parcel_status', form, saved =>
    setForm({ ...EMPTY, ...Object.fromEntries(Object.entries(LIMITS).map(([field, limit]) => [field, typeof saved[field] === 'string' ? saved[field].slice(0, limit) : ''])) }));

  const change = (field, value) => {
    setForm(held => ({ ...held, [field]: value }));
    setErrors(held => held.filter(code => CONTROL[code] !== field && !(field === 'detail' && code === 'code') && !(code === 'contact.reach' && field === 'email')));
    setTried(false);
    real.clear();
  };
  const wrong = new Set([...errors, ...(real.result?.fields ?? [])]);
  const message = field => c.errors[ORDER.find(code => CONTROL[code] === field && wrong.has(code))];
  const send = async event => {
    event.preventDefault();
    if (real.sending) return;
    const { code, detail, consent, ...contact } = form;
    const draft = { service: STATUS_SERVICE.id, locale: lang, code, detail, contact, consent: { contact: consent, version: CONSENT_VERSION }, context: visitContext() };
    const answer = validateStatus({ ...draft, idempotencyKey: 'checked-on-the-device' });
    flushSync(() => setErrors(answer.ok ? [] : answer.errors));
    if (!answer.ok) {
      document.getElementById(domId(CONTROL[ORDER.find(id => answer.errors.includes(id))]))?.focus();
      return;
    }
    if (!intake) {
      setTried(true);
      return;
    }
    const accepted = await real.send(draft);
    if (!accepted) return;
    if (!accepted.test) track('parcel_status_request', { locale: lang });
    flushSync(() => setSent(accepted));
    heading.current?.focus();
  };

  if (sent) {
    return (
      <section data-sent className={cn(CARD, 'grid gap-4 p-5 sm:p-7')}>
        <h2 ref={heading} tabIndex={-1} className={cn(H3, 'text-[21px] outline-none')}>{c.sent}</h2>
        <IntakeAnswer lang={lang} result={sent} maybeStored={false} />
        <p className={TEXT}>{c.sentNote}</p>
        <Button type="button" variant="outline" size="pill" className="justify-self-start" onClick={() => { setSent(null); real.clear(); setForm({ ...form, code: '', detail: '', consent: false }); }}>{c.another}</Button>
      </section>
    );
  }
  const label = intake ? c.send : c.simulate;
  const input = (field, props) => (
    <FormField id={domId(field)} label={c[field]} error={message(field)}>
      {aria => <Input id={domId(field)} value={form[field]} maxLength={LIMITS[field]} onChange={event => change(field, event.target.value)} {...props} {...aria} />}
    </FormField>
  );
  return (
    <form noValidate onSubmit={send} data-status-form={formMode(intake, trial)} className={cn(CARD, 'grid gap-5 p-5 shadow-[0_24px_60px_-40px_rgb(0_29_89/0.55)] sm:p-7')}>
      <h2 className={cn(H2, 'text-[21px] sm:text-[24px]')}>{c.title}</h2>
      {input('code', { spellCheck: false, autoComplete: 'off', autoCapitalize: 'characters' })}
      <p className="-mt-3 text-[13px] leading-relaxed text-ink-muted">{c.codeHint}</p>
      <p aria-live="polite" className="-mt-2 text-sm leading-relaxed text-navy empty:hidden">{isInquiryReference(form.code) && c.reference}{isRegistrationCode(form.code) && c.registration}</p>
      <FormField id={domId('detail')} label={c.detail}>
        {() => <Textarea id={domId('detail')} rows={2} value={form.detail} maxLength={LIMITS.detail} onChange={event => change('detail', event.target.value)} />}
      </FormField>
      {input('name', { autoComplete: 'name' })}
      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {input('phone', { type: 'tel', autoComplete: 'tel' })}
        {input('email', { type: 'email', autoComplete: 'email' })}
        <p className="text-[13px] text-ink-muted sm:col-span-2">{c.reach}</p>
      </div>
      <ConsentField id={domId('consent')} checked={form.consent} onChange={consent => change('consent', consent)} error={message('consent')}>{c.consent} <PrivacyLink lang={lang} /></ConsentField>
      {(intake || trial)
        ? <Button type="submit" size="pill" disabled={real.sending} className="justify-self-start max-sm:w-full">{real.sending ? c.sending : label}</Button>
        : <p className="text-[15px] font-semibold text-navy">{c.off} <Link to={quotePath({ need: 'unsure' })} className={TEXT_LINK}>{c.offLink}</Link></p>}
      <p className="text-[13px] leading-relaxed text-ink-muted">{c.privacy}</p>
      <IntakeAnswer lang={lang} result={real.result} maybeStored={real.maybeStored} />
      <output data-simulated className="text-sm font-semibold text-navy empty:hidden">{tried && c.simulated}</output>
    </form>
  );
}
