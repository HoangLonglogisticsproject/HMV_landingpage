'use client';
import { Suspense, lazy, useEffect, useEffectEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Plus } from 'lucide-react';
import { FormField } from '@/components/common/FormField';
import { CARD, H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { giftCopy } from '@/data/logistics/giftParcels';
import { track } from '@/lib/analytics';
import { useRefresh } from '@/lib/navigation';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { cn } from '@/lib/utils';
import { GiftResult } from './GiftResult';
import { LaneFlag } from './LaneFlag';
import { ParcelFields } from './ParcelFields';
import { draftText, emptyForm, emptyItem, emptyParcel, fromHandoff } from './form';
import { ADDRESSES, MAX_ITEMS, MAX_PARCELS, ROLES, ROUTES, requestErrors, reviewParcel } from './rules';
import { seasonAt, vietnamDay } from './season';

// Loaded where HMV takes requests (`intake`), and on a review copy (`trial`), where it is simulated.
const GiftTrial = lazy(() => import('./GiftTrial').then(m => ({ default: m.GiftTrial })));

const HANDOFF = 'hmv_gift_check';
const CHOICE = 'flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border border-border bg-white px-4 py-2.5 text-[15px] font-semibold text-ink transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:text-navy';
const domId = field => `gift-${field}`;
/** The time to judge by. A device whose clock is behind cannot reopen an offer the server has closed. */
const clockOf = (now, live) => (live ? Math.max(now, Date.now()) : now);
const focusField = field => document.getElementById(domId(field))?.focus();

/** One choice out of a few, as cards. `hint`: the option the visitor's link was about, marked and never chosen for them. */
function Choices({ field, legend, options, value, error, hint, hinted, onChange, className }) {
  const title = domId(`${field}-legend`);
  return (
    <div className="grid gap-2">
      <p id={title} className="text-sm font-semibold text-ink">{legend}</p>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={title} className={cn('gap-2.5', className)}>
        {options.map(({ id, label, icon }, i) => (
          <label key={id} className={CHOICE}>
            <RadioGroupItem value={id} id={i === 0 ? domId(field) : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? domId(`${field}-error`) : undefined} />
            {icon}
            <span className="flex flex-col">
              {label}
              {hint === id && !value && <span className="text-xs font-medium text-brand">{hinted}</span>}
            </span>
          </label>
        ))}
      </RadioGroup>
      {error && <p id={domId(`${field}-error`)} className="text-[13px] text-destructive">{error}</p>}
    </div>
  );
}

/**
 * The first check of a gift parcel, on this device only: nothing is sent and nothing is saved while the visitor types.
 * `now` is the server's clock when the page was rendered; `live` is false on a review copy opened at another time.
 */
export function GiftCheck({ lang, now, live, lanes, hint, trial, intake }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [draft, setDraft] = useState('');
  // Items found outside the service: their category cannot be renamed to pass the check, only taken out of the parcel.
  const [refused, setRefused] = useState([]);
  const [separated, setSeparated] = useState([]);
  // The schedule changed while the page was open: said once, until the next check.
  const [changed, setChanged] = useState(false);
  const outcome = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const refresh = useRefresh();

  const state = seasonAt(now, { lanes });
  const c = giftCopy(lang, state.season);

  const forget = () => {
    setResult(null);
    setDraft('');
  };

  // The page is asked for again the minute the season or a lane ends, and when the visitor comes back to it later: an open tab
  // never keeps an offer that is over. The answer below was given under the earlier state, so it goes.
  const { changesAt } = state;
  const checkSeason = useEffectEvent(() => {
    if (!live || changesAt === null || Date.now() < changesAt) return;
    forget();
    // An agreement to go after Tết was for the lane as it was.
    setForm(held => ({ ...held, after: false }));
    setChanged(true);
    refresh();
  });
  useEffect(() => {
    // setTimeout takes at most 2^31 ms; a longer wait ends early, and the check itself decides.
    const timer = live && changesAt !== null ? setTimeout(checkSeason, Math.min(Math.max(0, changesAt - Date.now()) + 500, 2 ** 31 - 1)) : undefined;
    document.addEventListener('visibilitychange', checkSeason);
    window.addEventListener('pageshow', checkSeason);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', checkSeason);
      window.removeEventListener('pageshow', checkSeason);
    };
  }, [live, changesAt]);

  useLanguageHandoff(HANDOFF, { form, separated }, saved => {
    setForm(fromHandoff(saved.form));
    setSeparated(Array.isArray(saved.separated) ? saved.separated.filter(name => typeof name === 'string').slice(0, 20) : []);
  });

  /** Every change makes the earlier answer and draft untrue, and clears the message of the field it corrects. */
  const change = (patch, field) => {
    forget();
    setForm(held => ({ ...held, ...patch }));
    setErrors(({ [field]: _corrected, ...rest }) => rest);
  };
  /** The province and the word on a later departure belong to the request, not to the check: the answer stays, only the draft is written again. */
  const changeRequest = (patch, field) => {
    setDraft('');
    setForm(held => ({ ...held, ...patch }));
    setErrors(({ [field]: _corrected, ...rest }) => rest);
  };
  const count = (event, outcome) => track(event, { destination: form.route.toLowerCase(), role: form.role, outcome, locale: lang });
  // Another country: its postal code, messages and refusals are not this one's.
  const chooseRoute = route => {
    forget();
    setForm(held => ({ ...held, route, zip: '', after: false }));
    setErrors({});
    setRefused([]);
  };
  const changeParcels = (next, field) => {
    forget();
    setForm(held => ({ ...held, parcels: next(held.parcels) }));
    // A row added or removed moves the others: messages are by position, so they are asked for again by the next check.
    setErrors(held => (field ? Object.fromEntries(Object.entries(held).filter(([key]) => key !== field)) : {}));
  };
  const inParcel = (p, next) => parcels => parcels.map((parcel, i) => (i === p ? next(parcel) : parcel));
  const removeItem = (p, i) => {
    const item = form.parcels[p].items[i];
    if (refused.includes(item.key)) setSeparated(held => [...held, item.name.trim() || c.check.kinds[item.kind]]);
    changeParcels(inParcel(p, parcel => ({ ...parcel, items: parcel.items.length > 1 ? parcel.items.filter((_, n) => n !== i) : [emptyItem()] })));
  };

  const showErrors = found => {
    flushSync(() => setErrors(found));
    focusField(Object.keys(found)[0]);
  };
  const review = () => {
    const at = clockOf(now, live);
    return reviewParcel(form, { today: vietnamDay(at), lanes: seasonAt(at, { lanes }).lanes });
  };
  const check = event => {
    event.preventDefault();
    forget();
    const answer = review();
    if (answer.status === 'FIX') {
      showErrors(answer.errors);
      return;
    }
    count('gift_check', answer.status.toLowerCase());
    setChanged(false);
    const outside = (answer.stops ?? []).filter(({ code }) => code === 'excluded' || code === 'animalUS')
      .map(({ at }) => at.match(/\d+/g).map(Number)).map(([p, i]) => form.parcels[p].items[i].key);
    flushSync(() => {
      setErrors({});
      setRefused(outside);
      setResult(answer);
    });
    outcome.current?.focus();
  };
  const prepare = () => {
    // Asked again: the day or the lane may have changed since the check.
    const answer = review();
    if (answer.status !== 'REVIEW_REQUIRED') {
      setResult(answer.status === 'FIX' ? null : answer);
      if (answer.status === 'FIX') showErrors(answer.errors);
      return;
    }
    const missing = requestErrors(form, answer.lane);
    if (Object.keys(missing).length) {
      showErrors(missing);
      return;
    }
    flushSync(() => {
      setErrors({});
      setResult(answer);
      count('gift_draft');
      setDraft(draftText({ ...form, zip: answer.post }, separated, c, lang));
    });
    document.getElementById(domId('draft'))?.focus();
  };
  const reset = () => {
    forget();
    setForm(emptyForm());
    setErrors({});
    setRefused([]);
    setSeparated([]);
    setChanged(false);
  };

  const message = field => {
    const code = errors[field];
    if (!code) return undefined;
    return code === 'zip' ? c.errors.zip[form.route] : c.errors[code];
  };
  const today = vietnamDay(now);
  // On a lane operations have not confirmed the visitor prepares the text only: there is nothing to send it with.
  const taking = intake && result?.lane !== 'pending';
  const dates = [['ready', today], ['need', form.ready || today]];

  return (
    <div className="grid items-start gap-6 min-[1100px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <form noValidate autoComplete="off" onSubmit={check} className={cn(CARD, 'grid gap-7 p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-7')}>
        <Choices
          field="route"
          legend={c.check.route}
          options={ROUTES.map(id => ({ id, label: c.lanes.names[id], icon: <LaneFlag id={id} className="w-7" /> }))}
          value={form.route}
          error={message('route')}
          hint={hint.route}
          hinted={c.check.hinted}
          onChange={chooseRoute}
          className="min-[560px]:grid-cols-3"
        />
        <Choices
          field="role"
          legend={c.check.role}
          options={ROLES.map(id => ({ id, label: c.check.roles[id] }))}
          value={form.role}
          error={message('role')}
          hint={hint.role}
          hinted={c.check.hinted}
          onChange={role => change({ role }, 'role')}
          className="min-[560px]:grid-cols-2"
        />
        <div className="grid gap-5 min-[560px]:grid-cols-2">
          <FormField id={domId('zip')} label={c.check.zip[form.route]} error={message('zip')}>
            {aria => <Input id={domId('zip')} value={form.zip} maxLength={10} spellCheck={false} autoCapitalize="characters" inputMode={form.route === 'AU' ? 'numeric' : 'text'} onChange={e => change({ zip: e.target.value }, 'zip')} {...aria} />}
          </FormField>
          <FormField id={domId('address')} label={c.check.address} error={message('address')}>
            {aria => (
              <NativeSelect id={domId('address')} value={form.address} onChange={e => change({ address: e.target.value }, 'address')} {...aria}>
                <option value="">{c.check.choose}</option>
                {ADDRESSES.map(id => <option key={id} value={id}>{c.check.addresses[id]}</option>)}
              </NativeSelect>
            )}
          </FormField>
        </div>

        {form.parcels.map((parcel, p) => (
          <ParcelFields
            key={parcel.key}
            c={c}
            parcel={parcel}
            position={p}
            only={form.parcels.length === 1}
            refused={refused}
            message={message}
            domId={domId}
            onSize={(side, value) => changeParcels(inParcel(p, held => ({ ...held, [side]: value })), side === 'kg' ? `p${p}-kg` : Object.keys(errors).find(key => errors[key] === 'dims' && key.startsWith(`p${p}-`)) ?? `p${p}-l`)}
            onItem={(i, patch) => changeParcels(inParcel(p, held => ({ ...held, items: held.items.map((item, n) => (n === i ? { ...item, ...patch } : item)) })), `p${p}-i${i}-${Object.keys(patch)[0]}`)}
            onAdd={parcel.items.length < MAX_ITEMS ? () => changeParcels(inParcel(p, held => ({ ...held, items: [...held.items, emptyItem()] }))) : undefined}
            onRemoveItem={i => removeItem(p, i)}
            onRemove={() => changeParcels(parcels => parcels.filter((_, i) => i !== p))}
          />
        ))}
        {form.parcels.length < MAX_PARCELS && (
          <Button type="button" variant="outline" size="chip" className="justify-self-start font-semibold" onClick={() => changeParcels(parcels => [...parcels, emptyParcel()])}>
            <Plus aria-hidden="true" />
            {c.check.addParcel}
          </Button>
        )}

        <div className="grid gap-x-5 gap-y-3 min-[560px]:grid-cols-2">
          {dates.map(([field, min]) => (
            <FormField key={field} id={domId(field)} label={c.check[field]} error={message(field)}>
              {aria => <Input id={domId(field)} type="date" min={min} value={form[field]} onChange={e => change({ [field]: e.target.value }, field)} {...aria} />}
            </FormField>
          ))}
          <p className="text-[13px] text-ink-muted min-[560px]:col-span-2">{c.check.dateNote} {c.check.required}</p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <Button type="submit" size="pill">{c.check.submit}</Button>
          <Button type="button" variant="link" size="text" className="min-h-11" onClick={reset}>{c.check.reset}</Button>
          <p role="alert" className="text-sm font-semibold text-destructive">{Object.keys(errors).length > 0 && c.check.fix}</p>
        </div>
      </form>

      <div className="grid gap-6 min-[1100px]:sticky min-[1100px]:top-28">
        <output className={cn('block rounded-lg bg-amber-50 px-4 py-3 text-[15px] font-semibold text-amber-900 ring-1 ring-amber-300', !changed && 'sr-only')}>{changed && c.check.changed}</output>
        {!result && (
          <aside aria-labelledby={domId('aside')} className="grid gap-3 rounded-2xl bg-sky p-5 sm:p-6">
            <h3 id={domId('aside')} className={H3}>{form.route ? c.lanes.names[form.route] : c.aside.title}</h3>
            {form.route && <p className="text-[15px] leading-relaxed text-ink">{c.routes[form.route]}</p>}
            {form.route && <p className="mt-2 text-sm font-semibold text-navy">{c.aside.title}</p>}
            <ul className="grid list-disc gap-1.5 pl-5 text-[15px] leading-relaxed text-ink">{c.aside.items.map(item => <li key={item}>{item}</li>)}</ul>
            <p className="text-sm text-ink-muted">{c.aside.later}</p>
          </aside>
        )}
        {separated.length > 0 && (
          <div className={cn(CARD, 'grid gap-2 p-5')}>
            <h3 className={H3}>{c.check.separated}</h3>
            <ul className="list-disc pl-5 text-sm leading-relaxed text-ink">{separated.map((name, i) => <li key={`${i}-${name}`}>{name}</li>)}</ul>
          </div>
        )}
        <GiftResult
          c={c}
          form={form}
          result={result}
          intake={taking}
          draft={draft}
          heading={outcome}
          domId={domId}
          message={message}
          onRequest={changeRequest}
          onCopied={() => count('gift_copy')}
          onPrepare={prepare}
        />
        {(trial || taking) && result && draft && (
          <Suspense fallback={null}>
            <GiftTrial lang={lang} form={form} lane={result.lane} now={() => clockOf(now, live)} lanes={lanes} intake={taking} />
          </Suspense>
        )}
      </div>
    </div>
  );
}
