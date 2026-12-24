'use client';
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, Check, Mail, RotateCcw } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { QueryProvider } from '@/components/common/QueryProvider';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { createInquiryMailto, hasEmailDraft } from '@/features/inquiries/inquiry';
import { MessagingPreference } from '@/features/inquiries/MessagingPreference';
import { NO_MESSAGING, messagingLine, remainingErrors, withMessaging } from '@/features/inquiries/messaging';
import { useInquiryMutation } from '@/features/inquiries/useInquiryMutation';
import { FORMS } from '@/features/route-assessment/forms';
import { LIMITS, SHIPMENT } from '@/features/route-assessment/validation';
import { withKey } from '@/features/trade-desk/submission';
import { visitContext } from '@/features/trade-desk/visit';
import { track } from '@/lib/analytics';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// The shipment form, in three configurations (FORMS): the route assessment of the Vietnam–Cambodia consolidation page
// (POST /api/route-assessment), the general logistics inquiry of the Contact page (POST /api/logistics-inquiry) and HMV Commerce
// Network's partnership assessment (POST /api/commerce-cargo: aggregated volumes and choices, no free text). Through the
// inquiry port (`@/lib/inquiry`), with the Trade Desk's discipline: the server's validation checked here first, one idempotency
// key per exact content (an exact retry reuses it), "sent" and its reference only after a 201, otherwise the answers
// kept with a retry, and an email draft only where a commercial mailbox is configured. The commodity Trade Desk is untouched.
const CONTACT = ['company', 'name', 'email', 'phone'];
// The required fields of a configuration (`required`, else the shipment's), with the contact's.
const requiredOf = fields => new Set([...(fields ?? ['origin', 'destination', 'cargo', 'volume']), 'company', 'email']);
const MULTILINE = new Set(['cargo', 'notes']);
const INPUT = {
  email: { type: 'email', autoComplete: 'email' },
  phone: { type: 'tel', autoComplete: 'tel' },
  company: { autoComplete: 'organization' },
  name: { autoComplete: 'name' },
  skus: { inputMode: 'numeric' },
  monthlyKg: { inputMode: 'numeric' },
  monthlyCbm: { inputMode: 'decimal' },
};
const emptyOf = fields => Object.fromEntries([...fields, ...CONTACT].map(field => [field, '']));
/** The validation's name for a form field: contact fields are nested in the request. */
const errorKey = field => (CONTACT.includes(field) ? `contact.${field}` : field);
// Floated: a normal flex item rather than a legend drawn into the fieldset's border.
const LEGEND = 'float-left w-full font-display text-[16px] font-bold text-navy';

/** The field's control: a select of the configuration's `choices` (names in `lang`), a text area or an input. */
function Control({ field, choices, lang, copy, ...props }) {
  if (choices) {
    return (
      <NativeSelect {...props}>
        <option value="">{copy.choose}</option>
        {Object.entries(choices).map(([id, name]) => (
          <option key={id} value={id}>
            {name[lang]}
          </option>
        ))}
      </NativeSelect>
    );
  }
  if (MULTILINE.has(field)) return <Textarea {...props} />;
  return <Input {...INPUT[field]} {...props} />;
}

/** @param {{ lang: 'en' | 'vi', copy: any, source: string, kind?: keyof typeof FORMS }} props `copy`: the page copy's `form`; `source`: the call to action's slug; `kind`: the form's configuration */
export function RouteAssessmentForm(props) {
  return (
    <QueryProvider>
      <ShipmentForm {...props} />
    </QueryProvider>
  );
}

function ShipmentForm({ lang, copy, source, kind = 'consolidation' }) {
  const { service, endpoint, validate, route, trackSource, fields = SHIPMENT, choices, emailDraft = true } = FORMS[kind];
  const required = requiredOf(FORMS[kind].required);
  const uid = useId();
  const form = useRef(null);
  // The last submission: its content fingerprint and idempotency key.
  const submission = useRef(null);
  const [values, setValues] = useState(() => emptyOf(fields));
  const [messaging, setMessaging] = useState(NO_MESSAGING);
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState([]);
  const inquiry = useInquiryMutation(endpoint);
  const [failure, setFailure] = useState(/** @type {'failed' | 'unconfirmed' | null} */ (null));
  const sending = inquiry.isPending;
  // The first field with an error, focused once the form shows it: the server's answer arrives while the fieldsets are
  // disabled, when no field takes focus.
  const invalid = useRef(/** @type {string | null} */ (null));

  useEffect(() => {
    if (!invalid.current || sending) return;
    form.current?.querySelector(`[data-field="${invalid.current}"]`)?.focus();
    invalid.current = null;
  });

  /** The request as it would be sent now: an exact retry keeps the key, any change takes a new one. */
  const prepare = () => {
    const { company, name, email, phone, ...shipment } = values;
    const draft = { locale: lang, service: service.id, source, ...shipment, ...withMessaging({ company, email, name, phone }, consent, messaging), context: visitContext(), website };
    const { inquiry: request, fingerprint } = withKey(draft, submission.current);
    submission.current = { fingerprint, key: request.idempotencyKey };
    return request;
  };

  /** Errors of fields the buyer can correct, shown at their fields, the first one focused; false when there are none. */
  const showErrors = found => {
    const own = found.filter(f => form.current?.querySelector(`[data-field="${f}"]`));
    setErrors(own);
    invalid.current = own[0] ?? null;
    return own.length > 0;
  };

  /** The server refused the request (InquiryRefused), or gave no answer. */
  const refuse = error => {
    // 409: this key was used for other content; the next attempt takes a new one.
    if (error.status === 409) submission.current = null;
    if (error.status === 400 && showErrors(error.fields)) return;
    // 'unconfirmed': the request may be stored. A retry (same key) is safe, an email could make a second lead.
    setFailure(error.reason === 'unconfirmed' ? 'unconfirmed' : 'failed');
  };

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const request = prepare();
    const check = validate(request);
    if (!check.ok) {
      if (!showErrors(check.errors)) setFailure('failed');
      return;
    }
    setErrors([]);
    setFailure(null);
    try {
      const { test } = await inquiry.mutateAsync(request);
      // A TEST submission (a test session or a Preview deployment: the server says so) is not a lead.
      if (!test) track('generate_lead', { product: service.id, locale: lang, route, ...(trackSource && { source }) });
    } catch (error) {
      refuse(error);
    }
  }

  const change = (field, value) => {
    setValues(v => ({ ...v, [field]: value }));
    setErrors(e => e.filter(f => f !== errorKey(field)));
  };

  // The fallback when the endpoint cannot take the request: the same answers as an email draft.
  const mailto = () => {
    const { company, name, email, phone, origin, destination, cargo, volume, frequency, notes } = values;
    // The helper leaves out empty values.
    const requirements = [['Origin', origin], ['Cargo', cargo], ['Expected frequency', frequency], ['Phone', phone], ['Preferred contact', messagingLine(messaging)]];
    const draft = createInquiryMailto({ company, name, email, product: service.name, destination, volume, requirements, message: notes });
    if (draft) window.location.assign(draft);
  };

  const restart = () => {
    setValues(emptyOf(fields));
    setMessaging(NO_MESSAGING);
    setConsent(false);
    setFailure(null);
    inquiry.reset();
    submission.current = null;
  };

  if (inquiry.isSuccess) {
    return (
      <output className="flex flex-col items-start gap-3 rounded-2xl border border-emerald-600/30 bg-white p-6 sm:p-8">
        <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
          <Check className="size-5" aria-hidden="true" />
        </span>
        <p className="text-lg font-semibold text-navy">{copy.sent.title}</p>
        <p className="text-sm text-ink-muted">
          {copy.sent.text} <strong className="font-semibold text-navy">{inquiry.data.reference}</strong>
        </p>
        <Button type="button" variant="link" size="text" onClick={restart}>{copy.sent.another}</Button>
      </output>
    );
  }

  const field = name => {
    const id = `${uid}-${name}`;
    const error = errors.includes(errorKey(name)) ? copy.errors[errorKey(name)] : null;
    return (
      <FormField key={name} id={id} label={copy.labels[name]} note={required.has(name) ? undefined : `(${copy.optional})`} error={error} className={MULTILINE.has(name) ? 'sm:col-span-2' : undefined}>
        {aria => (
          <Control
            field={name}
            choices={choices?.[name]}
            lang={lang}
            copy={copy}
            id={id}
            name={name}
            value={values[name]}
            maxLength={LIMITS[errorKey(name)]}
            placeholder={copy.hints[name]}
            aria-required={required.has(name) || undefined}
            data-field={errorKey(name)}
            onChange={e => change(name, e.target.value)}
            {...aria}
          />
        )}
      </FormField>
    );
  };
  return (
    <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-5 rounded-2xl border border-border/70 bg-white p-5 shadow-[0_24px_48px_-36px_rgb(0_29_89/0.6)] sm:p-7">
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-3">
        <legend className={LEGEND}>{copy.groups.shipment}</legend>
        <div className="grid gap-4 sm:grid-cols-2">{fields.map(field)}</div>
      </fieldset>
      <fieldset disabled={sending} className="flex min-w-0 flex-col gap-3">
        <legend className={cn(LEGEND, 'border-t border-border/60 pt-5')}>{copy.groups.contact}</legend>
        <div className="grid gap-4 sm:grid-cols-2">{CONTACT.map(field)}</div>
        <MessagingPreference
          lang={lang}
          id={name => `${uid}-${name}`}
          held={messaging}
          phone={values.phone}
          errors={errors}
          onChange={next => {
            setMessaging(next);
            setErrors(list => remainingErrors(list, next));
          }}
          className="pt-1"
        />
        <ConsentField
          id={`${uid}-consent`}
          data-field="consent.contact"
          checked={consent}
          onChange={checked => {
            setConsent(checked);
            setErrors(list => list.filter(f => f !== 'consent.contact'));
          }}
          error={errors.includes('consent.contact') ? copy.errors['consent.contact'] : null}
        >
          {copy.consent}{' '}
          <Link to="/privacy" className="text-brand underline underline-offset-2">
            {copy.privacy}
          </Link>
        </ConsentField>
      </fieldset>
      {/* A field hidden from people: filled in, the request is accepted and never delivered. */}
      <input className="desk-hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={website} onChange={e => setWebsite(e.target.value)} />
      {failure && !sending && (
        <Alert>
          <p>{failure === 'unconfirmed' ? copy.failed.unconfirmed : copy.failed.text}</p>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            <Button type="submit" variant="link" size="text" className="text-sm">
              <RotateCcw aria-hidden="true" />
              {copy.failed.retry}
            </Button>
            {failure === 'failed' && emailDraft && hasEmailDraft() && (
              <Button type="button" variant="link" size="text" className="text-sm" onClick={mailto}>
                <Mail aria-hidden="true" />
                {copy.failed.email}
              </Button>
            )}
          </div>
        </Alert>
      )}
      <Button type="submit" size="pill" disabled={sending} className="self-start">
        {sending ? copy.sending : copy.submit}
        <ArrowRight aria-hidden="true" />
      </Button>
    </form>
  );
}
