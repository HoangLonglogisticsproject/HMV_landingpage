import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ChevronDown, Info, TriangleAlert } from 'lucide-react';
import { ConsentField, FormField } from '@/components/common/FormField';
import { OneOf } from '@/components/common/OneOf';
import { CARD, H2, H3 } from '@/components/common/pageClasses';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { placeIn } from '@/data/logistics/destinations';
import { PrivacyLink } from '@/features/inquiries/IntakeAnswer';
import { own } from '@/lib/own';
import { cn } from '@/lib/utils';
import { CHANNELS, MOST_DIGITS, ORDER_LIMITS, ORIGINS, PAYERS, ROLES, amountField, currenciesOf, declaredOf, fieldsOf, namesOthers, orderErrors } from './contract';
import { Handover } from './Handover';
import { endsOf, figure } from './words';

const domId = field => `order-${field}`;
/** What to say of each field that has to be corrected; a field of the other people is asked for like the visitor's own. */
const MESSAGE = {
  role: 'role', name: 'person', senderName: 'person', recipientName: 'person', phone: 'phone', senderPhone: 'phone', recipientPhone: 'phone', email: 'email', pickupStreet: 'street', street: 'street',
  pickupWard: 'ward', currency: 'currency', note: 'long', agree: 'consent', people: 'consent', goods: 'consent', messaging: 'messaging',
};
const APPS = { zalo: 'Zalo', whatsapp: 'WhatsApp' };
/** How a phone number begins where the person is. */
const DIAL = { VN: '+84', US: '+1', GB: '+44', AU: '+61', CA: '+1', KR: '+82', JP: '+81', SG: '+65', DE: '+49', FR: '+33' };
const dialAt = ({ id }) => `${DIAL[id] ?? '+'} …`;

const Group = ({ title, note, children }) => (
  <section className="grid gap-4 border-t border-border pt-6">
    <div className="grid gap-1"><h3 className={cn(H3, 'text-[18px]')}>{title}</h3>{note && <p className="text-[14px] leading-snug text-ink-muted">{note}</p>}</div>
    {children}
  </section>
);

/** How HMV uses what is asked here, beside the question: a draft until HMV approves it (data/company/privacy.js is the notice in force). */
const DataNote = ({ c, trial }) => (
  <details className="group rounded-xl border border-border bg-white px-4 open:pb-4">
    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">{c.title}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
    <ul className="grid list-disc gap-1.5 pl-5 text-[14px] leading-relaxed text-ink">{c.items.map(item => <li key={item}>{item}</li>)}</ul>
    {trial && <p className="pt-3 text-[13.5px] font-medium text-amber-800">{c.draft} {c.trial}</p>}
  </details>
);

/** The people and the addresses the parcel travels with, each field under its heading: only those this order needs (contract.js fieldsOf). `handover`: where HMV takes parcels. */
function Travel({ c, lang, vietnam, parcel, order, addOns, input, handover }) {
  const [from, to] = endsOf(parcel, lang, vietnam);
  const needed = new Set(fieldsOf(order.role, parcel, addOns));
  const withPlace = ({ name, place }) => place || name;
  const person = who => needed.has(`${who}Name`) && (
    <>
      {input(`${who}Name`, c[`${who}Name`], { autoComplete: 'off' })}
      {input(`${who}Phone`, c[`${who}Phone`], { type: 'tel', autoComplete: 'off', placeholder: dialAt(who === 'sender' ? from : to) })}
    </>
  );
  const pair = 'grid gap-4 sm:grid-cols-2';
  const isCollected = needed.has('pickupStreet');
  const isBrought = !isCollected && parcel.way === 'out' && handover.points.length > 0;
  return (
    <>
      <Group title={c.sender} note={!isCollected && (isBrought ? c.handover.known : c.handover[parcel.way])}>
        {needed.has('senderName') && <div className={pair}>{person('sender')}</div>}
        {isBrought && <Handover {...handover} area={parcel.vn} lang={lang} />}
        {isCollected && (
          <fieldset className="grid min-w-0 gap-3">
            <legend className="float-left text-[15px] font-semibold text-navy">{c.pickup(withPlace(from))}</legend>
            <div className={cn(pair, 'clear-both pt-2')}>{input('pickupStreet', c.street)}{input('pickupWard', c.ward)}</div>
          </fieldset>
        )}
      </Group>
      <Group title={c.recipient}>
        {needed.has('recipientName') && <div className={pair}>{person('recipient')}</div>}
        <fieldset className="grid min-w-0 gap-3">
          <legend className="float-left text-[15px] font-semibold text-navy">{c.delivery(withPlace(to))}</legend>
          <div className={cn(pair, 'clear-both pt-2')}>{input('street', c.street)}{needed.has('town') && input('town', parcel.way === 'in' ? c.ward : c.town)}</div>
        </fieldset>
      </Group>
    </>
  );
}

/**
 * What customs asks of the goods: the value of each line, for the whole of it, and where they were made. `duty`: what the country of arrival takes for a parcel of
 * this purpose, where its rule was read; what it comes to is never said, because customs decides.
 */
function Customs({ c, lang, parcel, order, place, message, input, onChange }) {
  const { items, purpose, way, country } = parcel;
  const isSingle = items.length === 1;
  const total = declaredOf(parcel, order);
  const duty = way === 'out' && own(own(c.duty, country) ?? {}, purpose);
  const isAbove = duty && country === 'US' && purpose === 'gift' && order.currency === 'USD' && total > 100;
  const setAmount = (index, value) => onChange({ amounts: items.map((_, i) => (i === index ? value : order.amounts[i] ?? '')) });
  const amounts = items.map(({ name, qty }, i) => (
    <FormField key={amountField(i)} id={domId(amountField(i))} label={isSingle ? c.amount : c.amountOf(name, qty)} error={message(amountField(i))}>
      {aria => <Input id={domId(amountField(i))} value={order.amounts[i] ?? ''} maxLength={MOST_DIGITS} inputMode="decimal" onChange={event => setAmount(i, event.target.value)} {...aria} />}
    </FormField>
  ));
  const currency = (
    <FormField key="currency" id={domId('currency')} label={c.currency} error={message('currency')} className={cn(!isSingle && 'max-w-[7.5rem]')}>
      {aria => <NativeSelect id={domId('currency')} value={order.currency} onChange={event => onChange({ currency: event.target.value })} {...aria}>{currenciesOf(parcel).map(code => <option key={code}>{code}</option>)}</NativeSelect>}
    </FormField>
  );
  return (
    <Group title={c.customs} note={c.amountNote}>
      {/* Beside the one value, or before several: a name of any length may stand over each. */}
      <div className={cn('grid items-start gap-3 sm:max-w-[30rem]', isSingle && 'grid-cols-[minmax(0,1fr)_6.25rem]')}>{isSingle ? [amounts, currency] : [currency, amounts]}</div>
      {!isSingle && total > 0 && <output className="text-[15px] font-semibold text-navy">{c.declared(figure(total, lang), order.currency)}</output>}
      <OneOf id={domId('origin')} legend={c.origin} options={ORIGINS.map(id => [id, id === 'here' ? c.origins.here(place) : c.origins.mixed])} value={order.origin} error={message('origin')} onChange={origin => onChange({ origin })} className="sm:grid-cols-2" />
      {order.origin === 'mixed' && input('madeIn', c.madeIn, { placeholder: c.madeInHint })}
      {duty && <p data-duty={purpose} className="flex gap-2.5 rounded-lg bg-sky px-3.5 py-2.5 text-[14px] leading-snug text-navy"><Info className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />{duty}</p>}
      {isAbove && <output data-above className="flex gap-2.5 rounded-lg bg-amber-50 px-3.5 py-2.5 text-[14px] leading-snug text-amber-900"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{c.above}</output>}
    </Group>
  );
}

/**
 * The third step: who registers, who sends, who receives and who pays are four questions, because they may be four people. `kind`: what is sent
 * (contract.js requestKind). A registration is complete with this form. Otherwise HMV answers first, and everything but the way to answer may wait; of a route
 * nobody has confirmed it is not even asked. `refused`: fields the server sent back.
 */
export function OrderForm({ c: words, lang, parcel, addOns, order, kind, refused, trial, handover, heading, onChange, onSend, children }) {
  const c = words.order;
  const [isTried, setTried] = useState(false);
  const form = useRef(/** @type {HTMLFormElement | null} */ (null));
  const firm = kind === 'registration';
  const at = { parcel, addOns, firm };
  const errors = { ...(isTried && orderErrors(order, at)), ...Object.fromEntries(refused.map(field => [field, field])) };
  const message = field => {
    if (!errors[field]) return undefined;
    if (field.startsWith('amount')) return words.errors.amount;
    return words.errors[field === 'town' && parcel.way === 'in' ? 'ward' : (MESSAGE[field] ?? field)];
  };
  const [from, to] = endsOf(parcel, lang, words.vietnam);
  /** The country of an end of the way, as a sentence has it: "the US". */
  const inside = ({ id, name }) => placeIn(id, lang) || name || words.abroad;
  const abroad = inside(from.id === 'VN' ? to : from);
  const input = (field, label, props) => (
    <FormField key={field} id={domId(field)} label={label} error={message(field)}>
      {aria => <Input id={domId(field)} value={order[field]} maxLength={ORDER_LIMITS[field]} onChange={event => onChange({ [field]: event.target.value })} {...props} {...aria} />}
    </FormField>
  );
  const consent = (field, text, props) => <ConsentField id={domId(field)} checked={order[field]} onChange={on => onChange({ [field]: on })} error={message(field)} {...props}>{text}</ConsentField>;
  const send = event => {
    event.preventDefault();
    if (!Object.keys(orderErrors(order, at)).length) {
      void onSend();
      return;
    }
    flushSync(() => setTried(true));
    // A field that waits behind a closed block opens it first.
    const first = /** @type {HTMLElement | null | undefined} */ (form.current?.querySelector('[aria-invalid="true"]'));
    const block = first?.closest('details');
    if (block) block.open = true;
    first?.focus();
  };
  const app = own(APPS, order.channel);
  // Open from the start where something is in it already; from then on it is the reader's to open and close.
  const [hasTravel] = useState(() => ['senderName', 'recipientName', 'street', 'town', 'pickupStreet', 'origin'].some(field => order[field]) || order.amounts.some(Boolean));
  const travel = (
    <>
      <Travel c={c} lang={lang} vietnam={words.vietnam} parcel={parcel} order={order} addOns={addOns} input={input} handover={{ c: words.handover, trial, ...handover }} />
      <Customs c={c} lang={lang} parcel={parcel} order={order} place={inside(from)} message={message} input={input} onChange={onChange} />
    </>
  );
  return (
    <form ref={form} id="parcel-order" noValidate onSubmit={send} aria-labelledby="step-title" className={cn(CARD, 'grid min-w-0 gap-6 border-border p-5 sm:p-7 [&_button]:scroll-mb-24 [&_input]:scroll-mb-24')}>
      <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{c.title[kind]}</h2>
      <OneOf id={domId('role')} legend={c.role} options={ROLES.map(role => [role, c.roles[parcel.way][role](abroad)])} value={order.role} error={message('role')} onChange={role => onChange({ role })} />
      <Group title={c.you}>
        <div className="grid gap-4 sm:grid-cols-2">
          {input('name', c.name, { autoComplete: 'name' })}
          {input('phone', c.phone, { type: 'tel', autoComplete: 'tel', placeholder: dialAt({ sender: from, recipient: to }[order.role] ?? { id: 'VN' }) })}
        </div>
        <OneOf id={domId('channel')} legend={c.channel} options={CHANNELS.map(id => [id, c.channels[id]])} value={order.channel} onChange={channel => onChange({ channel, messaging: false })} className="grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4" />
        {order.channel === 'email' && <div className="sm:max-w-[26rem]">{input('email', c.email, { type: 'email', autoComplete: 'email' })}</div>}
      </Group>
      {firm && travel}
      {kind === 'quotation' && (
        <details className="group rounded-xl border border-border px-4 open:pb-5" open={hasTravel || undefined}>
          <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-2 text-[15px] leading-snug font-semibold text-brand focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">{c.early}<ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" /></summary>
          <div className="grid gap-6">{travel}</div>
        </details>
      )}
      <Group title={c.payer} note={words.summary.unpaid}>
        <OneOf id={domId('payer')} legend={<span className="sr-only">{c.payer}</span>} options={PAYERS.filter(who => who !== order.role).map(who => [who, c.payers[who]])} value={order.payer === order.role ? 'registrant' : order.payer} onChange={payer => onChange({ payer })} className="grid-cols-2 sm:grid-cols-3" />
        <FormField id={domId('note')} label={c.note} note={words.parcel.optional} error={message('note')}>
          {aria => <Textarea id={domId('note')} rows={2} value={order.note} maxLength={ORDER_LIMITS.note} placeholder={c.noteHint} onChange={event => onChange({ note: event.target.value })} className="min-h-20" {...aria} />}
        </FormField>
      </Group>
      <Group title={c.consents}>
        <div>
          {consent('agree', <>{c.agree} <PrivacyLink lang={lang} /></>)}
          {namesOthers(order, parcel, addOns, firm) && consent('people', c.people)}
          {firm && consent('goods', c.goods)}
          {app && consent('messaging', c.messaging(app))}
          {consent('reminders', c.reminders, { required: false })}
        </div>
        <DataNote c={c.data} trial={trial} />
      </Group>
      <p className="flex gap-2.5 text-[14px] leading-relaxed text-ink-muted"><Info className="mt-1 size-4 shrink-0" aria-hidden="true" />{c.notBooking[kind]}</p>
      {children}
    </form>
  );
}
