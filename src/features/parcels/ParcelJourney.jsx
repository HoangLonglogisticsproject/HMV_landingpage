'use client';
import { useEffect, useEffectEvent, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FlaskConical } from 'lucide-react';
import { QueryProvider } from '@/components/common/QueryProvider';
import { CARD, H1, H2, HERO_SKY, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { WaySwitch } from '@/components/common/WaySwitch';
import { Button } from '@/components/ui/button';
import { parcelWords } from '@/data/logistics/parcels';
import { quotePath } from '@/data/logistics/freight';
import { campaignTitle } from '@/data/logistics/giftCampaign';
import { IntakeAnswer } from '@/features/inquiries/IntakeAnswer';
import { useIntake } from '@/features/inquiries/useIntake';
import { newKey } from '@/features/trade-desk/submission';
import { visitContext } from '@/features/trade-desk/visit';
import { track, trackAccepted } from '@/lib/analytics';
import { askParcelQuote, registrationUrl } from '@/lib/inquiry';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { CONSENTS, PARCEL_SERVICE, UNDECLARED, currenciesOf, isOrderField, requestKind } from './contract';
import { AFRESH, abroad, facing, go, isDone, keep, linkAt, placeOf, stay, useJourney } from './journey';
import { OrderForm } from './OrderForm';
import { ParcelForm } from './ParcelForm';
import { Registration } from './Registration';
import { RouteMap } from './RouteMap';
import { EMPTY_ITEM, EMPTY_PARCEL, asksRoute, orderOf, parcelErrors, standing } from './rules';
import { ServiceStep } from './ServiceStep';
import { PLACE } from './steps';
import { Stepper } from './Stepper';
import { COLUMNS, EditButton, Route, Summary, Total } from './Summary';
import { parcelLine } from './words';

/** What the server refuses because the price, the lane or the season is no longer what the page shows. */
const STALE = new Set(['quoteExpired', 'quoteChanged', 'stopped', 'parcel']);

const canConfirm = (quote, choice) => quote?.status === 'confirm' || (quote?.status === 'priced' && orderOf(quote, choice).chosen !== null);
/** The step the address asks for, as far as the parcel and the choice go. */
function stepOf(place, isSound, quote, choice) {
  if (isDone(place)) return 'done';
  if (!isSound || !['service', 'confirm'].includes(place)) return 'parcel';
  return place === 'confirm' && canConfirm(quote, choice) ? 'confirm' : 'service';
}
const askQuote = async (parcel, signal) => {
  const { status, body } = await askParcelQuote(parcel, signal);
  if (status !== 200) throw new Error(`no quote: ${status}`);
  return body;
};
/** An id as the events write it: `giftWrap` is `gift_wrap`. */
const slug = id => id.replaceAll(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
/** The answers already counted as seen: going back to one is not another look at a price. */
const counted = new WeakSet();

/** The way and the parcel in two lines, above the services on a phone. */
const RouteCard = ({ c, lang, parcel, onEdit }) => (
  <section aria-label={c.summary.title} className={cn(CARD, 'grid gap-2.5 border-border px-4 py-4 lg:hidden')}>
    <Route c={c} lang={lang} parcel={parcel} />
    <div className="flex items-center justify-between gap-4"><p className="text-[14.5px] leading-snug text-ink-muted">{parcelLine(parcel, c)}</p><EditButton c={c} onClick={onEdit} /></div>
  </section>
);

/** While the server works out the price, and when it does not answer. */
function Waiting({ c, heading, isError, onRetry }) {
  return (
    <div data-quote={isError ? 'failed' : 'loading'} className="grid min-h-72 content-start justify-items-start gap-4">
      <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{isError ? c.failed : c.loading}</h2>
      {isError && <Button type="button" size="pill" onClick={onRetry}>{c.retry}</Button>}
    </div>
  );
}

/** The way to send the order, or where to write instead while nothing can be recorded here. */
function Submit({ c, intake, kind, isSending }) {
  if (!intake) return <p className="text-[15px] font-semibold text-navy">{c.off} <Link to={quotePath({ need: 'unsure' })} className={TEXT_LINK}>{c.offLink}</Link></p>;
  return <Button type="submit" form="parcel-order" size="pill" disabled={isSending} className="min-h-13 w-full text-[16px]">{isSending ? c.sending : c.send[kind]}</Button>;
}

/**
 * The two-way journey: the parcel, its price and its services, who it travels between, and the registration. `states`: what HMV says of the lanes
 * of each direction now, and whether the season's campaign is on, which both belong to; `priced`: the ways this deployment has prices for; `trial`: a review copy; `intake`: a registration can be recorded
 * here; `handover`: where HMV takes parcels, in the page's language, and the page's clock (Handover.jsx); `crumbs`: the page's trail, made by the server. The view draws
 * the map's land (#world-land).
 */
export const ParcelJourney = props => <QueryProvider><Journey {...props} /></QueryProvider>;

function Journey({ lang, states, priced, trial, intake, handover, crumbs }) {
  const c = parcelWords(lang);
  const { place, from, parcel, choice, order, viewKey, touched, notice } = useJourney();
  const heading = useRef(/** @type {HTMLHeadingElement | null} */ (null));
  const top = useRef(/** @type {HTMLDivElement | null} */ (null));
  const sending = useIntake(registrationUrl());

  const isSound = Object.keys(parcelErrors(parcel)).length === 0;
  const wantsQuote = isSound && ['service', 'confirm'].includes(place);
  const answer = useQuery({ queryKey: ['parcel-quote', parcel], queryFn: ({ signal }) => askQuote(parcel, signal), enabled: wantsQuote, staleTime: Infinity, retry: 1, networkMode: 'always' });
  const quote = answer.data;
  const step = stepOf(place, isSound, quote, choice);
  const kind = quote && requestKind(quote, orderOf(quote, choice).asks);
  const filled = { ...order, currency: order.currency || currenciesOf(parcel)[0] };
  const about = { way: parcel.way, country: parcel.country.toLowerCase(), locale: lang };

  // Another step, or the same one with the server's answer: its heading is where the reader goes on, and the top of it what they see.
  const shown = step === 'service' ? `service ${quote?.status ?? ''}` : step;
  const before = useRef({ step, shown });
  useEffect(() => {
    if (before.current.shown === shown) return;
    const isMoved = before.current.step !== step;
    before.current = { step, shown };
    heading.current?.focus({ preventScroll: true });
    if (isMoved) top.current?.scrollIntoView({ behavior: 'instant' });
  }, [step, shown]);

  const seen = useEffectEvent(() => track('parcel_price_view', { ...about, outcome: asksRoute(quote) ? 'route' : quote.status }));
  const isShown = step === 'service' && Boolean(quote);
  useEffect(() => {
    if (!isShown || counted.has(quote)) return;
    counted.add(quote);
    seen();
  }, [isShown, quote]);

  // Refused because the page shows an older price: the new one is asked for, and nothing goes on without another yes.
  const refused = sending.result?.fields ?? [];
  const isStale = refused.some(field => STALE.has(field));
  const renew = useEffectEvent(() => {
    sending.clear();
    keep({ notice: 'renewed' });
    void answer.refetch();
    go('service', true);
  });
  useEffect(() => {
    if (isStale) renew();
  }, [isStale]);

  const change = patch => {
    if (!touched) track('form_start', { product: PARCEL_SERVICE.id, locale: lang });
    sending.clear();
    const isOther = patch.items !== undefined || patch.purpose !== undefined;
    keep({
      parcel: { ...parcel, ...patch }, touched: true, notice: choice.pkg ? 'changed' : '',
      // That everything is listed was said of the list as it was; so was the value of a line that is no longer where it stood.
      order: { ...order, ...(isOther && { goods: false }), ...(patch.items && patch.items.length !== parcel.items.length && { amounts: [] }) },
    });
  };
  const turn = way => {
    // From a registration, the next parcel: what is in this one has its code.
    const last = step === 'done' ? following() : { parcel, order };
    sending.clear();
    keep({ ...last, ...facing(last, way) });
    if (step === 'parcel') stay();
    else go('');
  };
  const choose = country => {
    const there = abroad({ parcel, order }, country);
    change(there.parcel);
    keep(there);
    stay();
    if (country) track('destination_select', { destination: country.toLowerCase(), source: 'parcels', locale: lang });
  };
  const write = patch => {
    sending.clear();
    keep({ order: { ...order, ...patch }, ...(patch.role && { linked: false }) });
    // Who they are is in the address, as in the link that may have said it.
    if (patch.role) stay();
  };
  const pick = (patch, id, isOn) => {
    keep({ choice: { ...standing(quote, choice), ...patch }, touched: true, notice: '' });
    if (patch.pkg) track('parcel_package_select', { ...about, package: slug(id) });
    if (patch.addOns) track(isOn ? 'parcel_service_add' : 'parcel_service_remove', { ...about, service: slug(id) });
  };
  const send = async () => {
    if (sending.sending) return;
    const key = viewKey || newKey();
    keep({ viewKey: key });
    const isPriced = quote.status === 'priced';
    const { total } = orderOf(quote, choice);
    const held = standing(quote, choice);
    const accepted = await sending.send({
      service: PARCEL_SERVICE.id, locale: lang, from, viewKey: key, parcel, choice: held, order: filled,
      seen: { at: isPriced ? quote.at : null, total: isPriced ? total : null }, context: visitContext(),
    });
    if (!accepted) return;
    if (kind === 'registration') trackAccepted('parcel_registration', accepted, { ...about, package: slug(held.pkg) });
    else trackAccepted('generate_lead', accepted, { ...about, product: PARCEL_SERVICE.id, route: `parcel_${kind}` });
    const registered = placeOf(`${accepted.reference}.${key}`);
    // They may have left for another page meanwhile.
    if (top.current) go(registered, true);
  };
  const link = linkAt(place);
  const isNew = viewKey !== '' && link.endsWith(viewKey);
  /** The next parcel, between the places of `last` and the same people: what is in it, how large it is and every agreement are asked again. */
  const following = (last = parcel) => ({
    parcel: { ...last, purpose: '', items: [EMPTY_ITEM], kg: '', l: '', w: '', h: '', unsized: false }, viewKey: '',
    order: { ...order, ...UNDECLARED, note: '', ...Object.fromEntries(CONSENTS.map(name => [name, false])) },
  });
  /** `recorded`: the parcel on the screen, for whoever opened its link without the people of it. */
  const again = recorded => {
    const { way, country, vn, region } = recorded ?? EMPTY_PARCEL;
    sending.clear();
    keep({ ...following(isNew ? parcel : { ...EMPTY_PARCEL, way, country, vn, region }), ...AFRESH });
    go('');
  };

  const edit = () => go('');
  const summary = (children, className) => <Summary c={c} lang={lang} parcel={parcel} quote={step === 'parcel' ? undefined : quote} choice={choice} onEdit={step === 'parcel' ? undefined : edit} className={cn('lg:sticky lg:top-28', className)}>{children}</Summary>;
  const note = <p className="text-[13.5px] leading-relaxed text-ink-muted">{trial && quote?.status === 'priced' && `${c.summary.example} `}{c.summary.note}</p>;
  return (
    <>
      <section aria-labelledby="page-title" className={cn('relative isolate -mt-(--site-content-clearance) overflow-hidden', HERO_SKY)}>
        <RouteMap lang={lang} way={parcel.way} country={parcel.country} vietnam={c.vietnam} className="absolute inset-y-0 right-0 -z-10 w-[56%] max-lg:hidden" />
        <div className={cn(WIDTH, 'grid justify-items-start gap-4 pt-5 pb-6 lg:gap-5 lg:pt-7 lg:pb-11')}>
          {crumbs}
          <h1 id="page-title" className={H1}>{c.h1}</h1>
          {states[parcel.way].event && <p data-season className="-mt-2 text-[16px] font-semibold text-brand lg:text-[18px]">{campaignTitle(lang, states[parcel.way].season).join(' ')}</p>}
          <WaySwitch name="parcel-way" way={parcel.way} words={c.way} onChange={turn} className="w-full sm:w-auto" />
        </div>
      </section>
      <div ref={top}><Stepper c={c.steps} step={step} onGo={id => go(PLACE[id])} /></div>
      <div className="bg-surface">
        <div className={cn(WIDTH, 'grid gap-6 pt-6 pb-12 max-lg:has-data-bar:pb-0 lg:gap-8 lg:pt-8 lg:pb-16')}>
          {trial && <p data-trial className="flex items-start gap-2.5 rounded-xl bg-amber-50 px-4 py-2.5 text-[14px] leading-snug font-medium text-amber-900"><FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{c.trial}</p>}
          <noscript><p className="text-[15px] font-semibold text-navy">{c.noScript}</p></noscript>
          {step === 'parcel' && (
            <div className={COLUMNS}>
              <ParcelForm c={c} lang={lang} parcel={parcel} state={states[parcel.way]} priced={priced} heading={heading} onChange={change} onCountry={choose} onNext={() => go('service')} />
              {summary(null, 'max-lg:hidden')}
            </div>
          )}
          {step === 'service' && (
            <>
              {quote?.status !== 'stopped' && <RouteCard c={c} lang={lang} parcel={parcel} onEdit={edit} />}
              {quote && !answer.isFetching
                ? <ServiceStep c={c} lang={lang} parcel={parcel} quote={quote} choice={choice} notice={notice} trial={trial} heading={heading} onChoice={pick} onEdit={edit} onNext={() => go('confirm')} total={<Total c={c} lang={lang} quote={quote} choice={choice} className="text-[clamp(19px,5.6vw,21px)] leading-tight" />} summary={button => summary(<>{button}{note}</>, 'max-lg:hidden')} />
                : <Waiting c={c.service} heading={heading} isError={answer.isError && !answer.isFetching} onRetry={() => void answer.refetch()} />}
            </>
          )}
          {step === 'confirm' && (
            <>
              <RouteCard c={c} lang={lang} parcel={parcel} onEdit={edit} />
              <div className={COLUMNS}>
                <OrderForm c={c} lang={lang} parcel={parcel} addOns={standing(quote, choice).addOns} order={filled} kind={kind} refused={refused.filter(isOrderField)} trial={trial} handover={handover} heading={heading} onChange={write} onSend={send}>
                  <IntakeAnswer lang={lang} result={sending.result} maybeStored={sending.maybeStored} />
                </OrderForm>
                {summary(
                  <>
                    <Submit c={c.order} intake={intake} kind={kind} isSending={sending.sending} />
                    {note}
                  </>,
                )}
              </div>
            </>
          )}
          {step === 'done' && <Registration c={c} lang={lang} held={link} isNew={isNew} handover={{ ...handover, trial }} heading={heading} onAgain={again} />}
        </div>
      </div>
    </>
  );
}
