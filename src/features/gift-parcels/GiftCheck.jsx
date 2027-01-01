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
import { FormNotOpened, FormOpening } from '@/features/inquiries/LateForm';
import { track } from '@/lib/analytics';
import { askGiftLanes } from '@/lib/inquiry';
import { useRefresh } from '@/lib/navigation';
import { own } from '@/lib/own';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { cn } from '@/lib/utils';
import { GiftResult, GiftSent } from './GiftResult';
import { LaneFlag } from './LaneFlag';
import { LaneState, LaneStatus } from './LaneStatus';
import { ParcelFields } from './ParcelFields';
import { heard, serverNow } from './clock';
import { draftText, emptyForm, emptyItem, emptyParcel, emptyPerson, fromHandoff, personFromHandoff } from './form';
import { ADDRESSES, CHECKED, MAX_ITEMS, MAX_PARCELS, ROLES, ROUTES, requestErrors, reviewParcel } from './rules';
import { seasonAt, vietnamDay } from './season';

// Loaded where HMV takes requests (`intake`), and on a review copy (`trial`), where it is simulated.
const GiftRequest = lazy(() => import('./GiftRequest').then(m => ({ default: m.GiftRequest })).catch(() => ({ default: FormNotOpened })));
/** How often an open tab looks at the clock and, where operations can close a lane by hand (`watch`), at the lanes. */
const KEEP_UP_MS = 30_000;

const HANDOFF = 'hmv_gift_check';
const CHOICE = 'flex min-h-13 cursor-pointer items-start gap-3 rounded-xl border border-border bg-white px-4 py-2.5 text-[15px] font-semibold text-ink transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:text-navy';
const domId = field => `gift-${field}`;
const focusField = field => document.getElementById(domId(field))?.focus();

/**
 * One choice out of a few, as cards. `hint`: the option the visitor's link was about, marked and never chosen for them. An option's `also` is
 * a line under its name, and its `data` the card's data attributes.
 */
function Choices({ field, legend, options, value, error, hint, hinted, onChange, className }) {
  const title = domId(`${field}-legend`);
  return (
    <div className="grid gap-2">
      <p id={title} className="text-sm font-semibold text-ink">{legend}</p>
      <RadioGroup value={value} onValueChange={onChange} aria-labelledby={title} className={cn('gap-2.5', className)}>
        {options.map(({ id, label, icon, also, data }, i) => (
          <label key={id} className={CHOICE} {...data}>
            <RadioGroupItem value={id} id={i === 0 ? domId(field) : undefined} aria-invalid={error ? true : undefined} aria-describedby={error ? domId(`${field}-error`) : undefined} className="mt-1" />
            {icon}
            <span className="flex flex-col gap-0.5 self-center">
              {label}
              {also}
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
 * `now` is the server's clock when the page was rendered; `live` is false on a review copy opened at another time. `watch`: operations can
 * close a lane at any moment (next/inquiry/laneBoard.js), so an open tab asks about them. `hint`: what the visitor's link says (`route`,
 * `role`, and `from`, where on the site it is): a role they chose themselves on the homepage is chosen here, an advert's is only marked.
 */
export function GiftCheck({ lang, now, live, lanes, hint, trial, intake, watch }) {
  const [form, setForm] = useState(() => ({ ...emptyForm(), role: hint.from.startsWith('home') ? hint.role : '' }));
  const [person, setPerson] = useState(emptyPerson);
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [draft, setDraft] = useState('');
  const [sent, setSent] = useState(null);
  // Items found outside the service: their category cannot be renamed to pass the check, only taken out of the parcel.
  const [refused, setRefused] = useState([]);
  const [separated, setSeparated] = useState([]);
  const outcome = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const notice = useRef(/** @type {HTMLOutputElement | null} */ (null));
  const refresh = useRefresh();
  const askedAt = useRef(0);

  const state = seasonAt(now, { lanes });
  const c = giftCopy(lang, state.season);
  const opens = intake || trial;
  /** What the page says of the chosen lane. An answer given under anything else no longer holds: it goes, and the visitor is told once. */
  const standingOf = route => JSON.stringify([opens, state.season, state.lanes[route], state.terms[route]]);
  const standing = standingOf(form.route);
  const changed = result !== null && result.standing !== standing;
  const answer = changed ? null : result;
  const sends = opens && Boolean(answer?.offer);
  const routes = [...CHECKED, ...ROUTES.filter(id => !CHECKED.includes(id) && id === form.route)].filter(id => own(lanes, id));

  const clock = () => (live ? serverNow() : now);

  // The page is asked for again once the season or a lane has ended, or when operations have changed a lane: every half minute, and when
  // the visitor comes back to the tab. Only after the lanes were answered: a refresh without a network leaves the page. Until then it stays
  // as it is, and the server decides again when a request is sent.
  const keepUp = useEffectEvent(async () => {
    const over = state.changesAt !== null && clock() >= state.changesAt;
    if (document.hidden || !(watch || over)) return;
    const next = await askGiftLanes();
    const said = of => JSON.stringify([of.season, of.lanes, of.terms]);
    // Not twice for one change: the new page needs a moment to arrive.
    if (!next || !(over || said(next) !== said(state)) || serverNow() - askedAt.current < 5_000) return;
    askedAt.current = serverNow();
    refresh();
  });
  useEffect(() => {
    if (!live) return undefined;
    const timer = setInterval(keepUp, KEEP_UP_MS);
    document.addEventListener('visibilitychange', keepUp);
    window.addEventListener('pageshow', keepUp);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', keepUp);
      window.removeEventListener('pageshow', keepUp);
    };
  }, [live]);

  // The page may open again as another document, in the other language or because the site was updated: what they typed about themselves goes
  // with the parcel, for the moment between the two documents of this one tab, and the consents are asked for again.
  useLanguageHandoff(HANDOFF, { form, separated, standing, person }, saved => {
    const held = fromHandoff(saved.form);
    // The page folds this check away (GiftParcelsView): whoever had begun it finds it open again.
    if (held.route) document.getElementById('check')?.closest('details')?.setAttribute('open', '');
    setForm(held);
    setPerson(personFromHandoff(saved.person));
    setSeparated(Array.isArray(saved.separated) ? saved.separated.filter(name => typeof name === 'string').slice(0, 20) : []);
    // Loaded again because the site was updated, and the lane is no longer what the visitor was told: said here as on a page that stayed open.
    if (held.route && typeof saved.standing === 'string' && saved.standing !== standingOf(held.route)) {
      setResult({ standing: saved.standing });
      notice.current?.scrollIntoView({ block: 'center' });
    }
  });
  useEffect(() => {
    if (live) heard(now);
    // The server answered and this is still the same document: what was kept for another one goes.
    try {
      sessionStorage.removeItem(HANDOFF);
    } catch { /* No storage: nothing was kept. */ }
  }, [live, now]);
  // A last handover or the end of the season is known beforehand: the page follows it then, not at the next half minute.
  useEffect(() => {
    const wait = state.changesAt === null ? 0 : state.changesAt - serverNow();
    // Within a day only: the half minute sees to a tab that is open for longer.
    if (!live || wait <= 0 || wait > 86_400_000) return undefined;
    const timer = setTimeout(keepUp, wait + 100);
    return () => clearTimeout(timer);
  }, [live, state.changesAt]);

  const forget = () => {
    setResult(null);
    setDraft('');
    setSent(null);
  };
  /** Every change makes the earlier answer and draft untrue, and clears the message of the field it corrects. */
  const change = (patch, field) => {
    forget();
    setForm(held => ({ ...held, ...patch }));
    setErrors(({ [field]: _corrected, ...rest }) => rest);
  };
  /** The names of the items, the province and the word on a later departure belong to the request, not to the check: the answer stays, only the draft is written again. */
  const changeRequest = (patch, field) => {
    setDraft('');
    setForm(held => ({ ...held, ...patch(held) }));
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
  const changeItem = (p, i, patch) => {
    const field = `p${p}-i${i}-${Object.keys(patch)[0]}`;
    const next = inParcel(p, parcel => ({ ...parcel, items: parcel.items.map((item, n) => (n === i ? { ...item, ...patch } : item)) }));
    if ('name' in patch) changeRequest(held => ({ parcels: next(held.parcels) }), field);
    else changeParcels(next, field);
  };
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
    const at = clock();
    return reviewParcel(form, { today: vietnamDay(at), ...seasonAt(at, { lanes }) });
  };
  const check = event => {
    event.preventDefault();
    const found = review();
    forget();
    if (found.status === 'FIX') {
      showErrors(found.errors);
      return;
    }
    count('gift_check', found.status.toLowerCase());
    const outside = (found.stops ?? []).filter(({ code }) => code === 'excluded' || code === 'animalUS')
      .map(({ at }) => at.match(/\d+/g).map(Number)).map(([p, i]) => form.parcels[p].items[i].key);
    flushSync(() => {
      setErrors({});
      setRefused(outside);
      // An agreement to wait until after Tết was for the lane as it was.
      setForm(held => ({ ...held, after: false }));
      setResult({ ...found, standing });
    });
    outcome.current?.focus();
  };
  /** Whether the parcel can go into a request, looked at again: the day or the lane may have changed since the check. What is missing is shown where it is corrected. */
  const ready = () => {
    const found = review();
    if (found.status !== 'FIX' && (found.lane !== answer?.lane || found.offer !== answer?.offer)) {
      setResult(answer && { ...answer, standing: '' });
      return false;
    }
    const missing = found.errors ?? requestErrors(form, found);
    if (Object.keys(missing).length) showErrors(missing);
    else setErrors({});
    return Object.keys(missing).length === 0;
  };
  const prepare = () => {
    if (!ready()) return;
    flushSync(() => {
      count('gift_draft');
      setDraft(draftText(form, separated, answer?.offer, c, lang));
    });
    document.getElementById(domId('draft'))?.focus();
  };
  const received = accepted => {
    flushSync(() => setSent(accepted));
    outcome.current?.focus();
  };
  const reset = () => {
    forget();
    setForm(emptyForm());
    setPerson(emptyPerson());
    setErrors({});
    setRefused([]);
    setSeparated([]);
  };

  const message = field => {
    const code = errors[field];
    if (!code) return undefined;
    return code === 'zip' ? c.errors.zip[form.route] : c.errors[code];
  };
  const today = vietnamDay(now);
  const dates = [['ready', today], ['need', form.ready || today]];

  return (
    <div className="grid items-start gap-6 min-[1100px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <form noValidate autoComplete="off" onSubmit={check} className={cn(CARD, 'grid gap-7 p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-7')}>
        <div className="grid gap-2">
          <Choices
            field="route"
            legend={c.check.route}
            options={routes.map(id => ({
              id,
              label: c.lanes.names[id],
              icon: <LaneFlag id={id} className="mt-1 w-7" />,
              also: <LaneState c={c} lang={lang} id={id} state={state} opens={opens} />,
              data: { 'data-lane': id, 'data-state': state.lanes[id] },
            }))}
            value={form.route}
            error={message('route')}
            hint={hint.route}
            hinted={c.check.hinted}
            onChange={chooseRoute}
            className={routes.length > 2 ? 'min-[700px]:grid-cols-3' : 'min-[560px]:grid-cols-2'}
          />
          <p className="text-[13px] text-ink-muted">{c.check.elsewhere}</p>
        </div>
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
            onItem={(i, patch) => changeItem(p, i, patch)}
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
        <output ref={notice} className={cn('block rounded-lg bg-amber-50 px-4 py-3 text-[15px] font-semibold text-amber-900 ring-1 ring-amber-300', !changed && 'sr-only')}>{changed && c.check.changed}</output>
        {!answer && (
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
        {sent && <GiftSent c={c} lang={lang} sent={sent} heading={outcome} onAgain={reset} />}
        {answer && !sent && (
          <GiftResult
            c={c}
            lang={lang}
            form={form}
            result={answer}
            status={<LaneStatus c={c} lang={lang} id={form.route} state={state} opens={opens} />}
            sends={sends}
            draft={draft}
            heading={outcome}
            domId={domId}
            message={message}
            onRequest={(patch, field) => changeRequest(() => patch, field)}
            onCopied={() => count('gift_copy')}
            onPrepare={prepare}
            onChangeDay={() => focusField('ready')}
          >
            {sends && (
              <Suspense fallback={<FormOpening lang={lang} />}>
                <GiftRequest lang={lang} form={form} lane={answer.lane} offer={answer.offer} from={hint.from} ready={ready} now={clock} lanes={lanes} intake={intake} person={person} onPerson={setPerson} onSent={received} onStale={refresh} />
              </Suspense>
            )}
          </GiftResult>
        )}
      </div>
    </div>
  );
}
