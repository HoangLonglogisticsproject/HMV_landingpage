import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ArrowRight, Globe, Plus, X } from 'lucide-react';
import { FormField } from '@/components/common/FormField';
import { OneOf } from '@/components/common/OneOf';
import { SearchPicker } from '@/components/common/SearchPicker';
import { FOCUS, H2, H3, TEXT_LINK } from '@/components/common/pageClasses';
import { quotePath } from '@/data/logistics/freight';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { NativeSelect } from '@/components/ui/native-select';
import { FEATURED, OTHER, destinationName } from '@/data/logistics/destinations';
import { hasLocalities, localityLine, localityName, searchLocalities } from '@/data/logistics/localities';
import { POSTAL_EXAMPLES, hasPostalFormat, postalCode, regionOfPostal } from '@/data/logistics/postal';
import { DestinationPicker } from '@/features/gift-parcels/DestinationPicker';
import { LaneSchedule } from '@/features/gift-parcels/DestinationState';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';
import { isRefusedKind } from '@/features/gift-parcels/request';
import { US_EXCLUDED } from '@/features/gift-parcels/rules';
import { requestOf } from '@/features/gift-parcels/season';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { ADDRESSES, EMPTY_ITEM, KINDS, LIMITS, MAX_ITEMS, PURPOSES, needsPostal, parcelErrors, writesCity } from './rules';

const domId = field => `parcel-${field}`;
const Hint = ({ children, className }) => <p className={cn('text-[13px] leading-snug text-ink-muted', className)}>{children}</p>;
const Warning = ({ children, ...props }) => <output {...props} className="block rounded-lg bg-amber-50 px-3.5 py-2.5 text-[14px] leading-snug text-amber-900">{children}</output>;

/** An area of Vietnam, or a region of the country at the other end, searched by any name people use for it; a name of several places is the customer's to settle. */
const LocalityPicker = ({ c, country, lang, ...props }) => (
  <SearchPicker {...props} none={c.none} several={c.several} search={query => searchLocalities(country, query)} nameOf={id => localityLine(country, id, lang)} />
);

/** The nine countries HMV puts first, one press each, and the whole list behind "another country". */
function Countries({ c, lang, way, country, state, error, onChoose }) {
  const isListed = FEATURED.includes(country);
  const [searches, setSearches] = useState(false);
  const isOther = !isListed && (country !== '' || searches);
  const choose = id => {
    setSearches(id === OTHER);
    onChoose(id === OTHER ? '' : id);
    if (id === OTHER) requestAnimationFrame(() => document.getElementById(domId('other'))?.focus());
  };
  const chips = [...FEATURED.map(id => ({ id, name: destinationName(id, lang), isClosed: requestOf(state, id) === null })), { id: OTHER, name: c.other, isClosed: false }];
  return (
    <div className="grid gap-3">
      <fieldset data-invalid={error && !isOther ? true : undefined} aria-describedby={error ? domId('country-error') : undefined} className="grid min-w-0 gap-2">
        <legend className="float-left text-sm font-semibold text-ink">{c.country[way]}</legend>
        <div className="clear-both grid grid-cols-2 gap-2 pt-2 min-[420px]:grid-cols-3 sm:grid-cols-5">
          {chips.map(({ id, name, isClosed }, i) => (
            <label key={id} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border border-border bg-white px-2.5 py-1.5 text-[14.5px] leading-tight text-ink transition-colors hover:border-brand/60 has-checked:border-brand has-checked:bg-sky has-checked:font-semibold has-checked:text-brand-dark has-checked:shadow-[inset_0_0_0_1px_var(--brand)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand">
              <input type="radio" name="parcel-country" id={i === 0 ? domId('country') : undefined} checked={id === OTHER ? isOther : country === id} onChange={() => choose(id)} className="sr-only" />
              {id === OTHER ? <Globe className="size-4.5 shrink-0 text-brand" aria-hidden="true" /> : <LaneFlag id={id} className="w-6" />}
              <span className="min-w-0">{name}{isClosed && <span className="block text-[11.5px] font-medium text-amber-800">{c.paused}</span>}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {isOther && (
        <FormField id={domId('other')} label={c.which} error={error}>
          {aria => <DestinationPicker id={domId('other')} lang={lang} value={country} onChange={onChoose} {...aria} />}
        </FormField>
      )}
      {error && !isOther && <FieldError id={domId('country-error')}>{error}</FieldError>}
    </div>
  );
}

/** What HMV does on this way, as soon as the country is known: prices on this page, a quotation, or nothing for now; before Tết, its schedule too. */
function LaneLine({ c, lang, parcel, state, priced }) {
  if (!parcel.country) return null;
  if (requestOf(state, parcel.country) === null) return <Warning data-lane="closed">{c.lane.closed}</Warning>;
  const answer = priced.includes(`${parcel.way}-${parcel.country}`) ? 'priced' : 'quoted';
  return <output data-lane={answer} className="block rounded-lg bg-sky px-3.5 py-2.5 text-[14px] leading-snug text-navy">{c.lane[answer]} <LaneSchedule state={state} id={parcel.country} lang={lang} /></output>;
}

/** The place in the other country: what its parcels are priced by comes first, and a code that names its state fills it in. `outside`: what to say of a code the U.S. service does not reach. */
function Abroad({ c, lang, parcel, outside, message, onChange }) {
  const { way, country, region, zip } = parcel;
  const found = regionOfPostal(country, postalCode(country, zip));
  const typeZip = value => {
    const state = regionOfPostal(country, postalCode(country, value));
    onChange({ zip: value, ...(state && !region && { region: state }) });
  };
  const isNeeded = needsPostal(parcel);
  const code = hasPostalFormat(country) && (
    <FormField key="zip" id={domId('zip')} label={c.zip[country] ?? c.zip.other} note={!isNeeded && c.optional} error={message('zip')}>
      {aria => <Input id={domId('zip')} value={zip} maxLength={LIMITS.zip} autoComplete="off" spellCheck={false} placeholder={c.zipHint(POSTAL_EXAMPLES[country])} onChange={event => typeZip(event.target.value)} onBlur={() => zip && onChange({ zip: postalCode(country, zip) || zip })} {...aria} />}
    </FormField>
  );
  const area = hasLocalities(country) && (
    <FormField key="region" id={domId('region')} label={c.region[country]} error={message('region')}>
      {aria => <LocalityPicker c={c} id={domId('region')} country={country} lang={lang} value={region} onChange={id => onChange({ region: id })} placeholder={c.regionHint} {...aria} />}
    </FormField>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {country === OTHER && (
        <FormField id={domId('place')} label={c.place} error={message('place')}>
          {aria => <Input id={domId('place')} value={parcel.place} maxLength={LIMITS.place} onChange={event => onChange({ place: event.target.value })} {...aria} />}
        </FormField>
      )}
      {isNeeded ? [code, area] : [area, code]}
      {writesCity(country) && (
        <FormField id={domId('city')} label={c.city} error={message('city')}>
          {aria => <Input id={domId('city')} value={parcel.city} maxLength={LIMITS.city} onChange={event => onChange({ city: event.target.value })} {...aria} />}
        </FormField>
      )}
      {way === 'out' && country === 'US' && US_EXCLUDED.test(zip) && <div className="sm:col-span-2"><Warning>{outside}</Warning></div>}
      {found && region && found !== region && (
        <output className="flex flex-wrap items-center gap-x-2 rounded-lg bg-amber-50 px-3.5 py-1.5 text-[14px] text-amber-900 sm:col-span-2">
          {c.zipElsewhere(postalCode(country, zip), localityName(country, found, lang))}
          <button type="button" onClick={() => onChange({ region: found })} className={cn(TEXT_LINK, 'min-h-10 cursor-pointer text-[14px] underline')}>{c.zipUse(localityName(country, found, lang))}</button>
        </output>
      )}
    </div>
  );
}

function Item({ c, parcel, item, index, message, onChange, onRemove }) {
  const field = name => domId(`i${index}-${name}`);
  const isOnly = parcel.items.length === 1;
  return (
    <li className="grid gap-2.5">
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem] items-start gap-3 sm:grid-cols-[minmax(0,5fr)_minmax(0,6fr)_5.5rem_2.75rem]">
        <FormField id={field('kind')} label={c.kind} error={message(`i${index}-kind`)} className="max-sm:col-span-2">
          {aria => (
            <NativeSelect id={field('kind')} value={item.kind} onChange={event => onChange({ kind: event.target.value })} {...aria}>
              <option value="">{c.choose}</option>
              {KINDS[parcel.way].map(id => <option key={id} value={id}>{c.kinds[id]}</option>)}
            </NativeSelect>
          )}
        </FormField>
        <FormField id={field('name')} label={c.name} error={message(`i${index}-name`)}>
          {aria => <Input id={field('name')} value={item.name} maxLength={LIMITS.name} placeholder={c.nameHint} onChange={event => onChange({ name: event.target.value })} {...aria} />}
        </FormField>
        <FormField id={field('qty')} label={c.qty} error={message(`i${index}-qty`)}>
          {aria => <Input id={field('qty')} value={item.qty} maxLength={LIMITS.qty} inputMode="numeric" onChange={event => onChange({ qty: event.target.value })} {...aria} />}
        </FormField>
        {!isOnly && (
          <button type="button" aria-label={c.remove(index + 1)} onClick={onRemove} className={cn('grid size-11 cursor-pointer place-items-center rounded-lg text-ink-muted hover:bg-sky hover:text-navy max-sm:col-span-2 max-sm:-mt-1 max-sm:w-auto max-sm:justify-self-end max-sm:px-3 sm:mt-[1.9rem]', FOCUS)}>
            <X className="size-5" aria-hidden="true" />
          </button>
        )}
      </div>
      {item.kind === 'excluded' && <Warning>{c.excluded}</Warning>}
      {parcel.way === 'out' && isRefusedKind(item.kind, parcel.country) && <Warning>{c.animalUS}</Warning>}
    </li>
  );
}

const SIZES = ['kg', 'l', 'w', 'h'];
function Size({ c, parcel, message, onChange }) {
  return (
    <div className="grid gap-4">
      <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-4">
        {SIZES.map(side => (
          <FormField key={side} id={domId(side)} label={c[side]} error={message(side)}>
            {aria => <Input id={domId(side)} value={parcel[side]} maxLength={LIMITS.size} inputMode="decimal" onChange={event => onChange({ [side]: event.target.value })} {...aria} />}
          </FormField>
        ))}
      </div>
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 text-[15px] text-ink">
        <Checkbox id={domId('unsized')} checked={parcel.unsized} onCheckedChange={on => onChange({ unsized: on === true })} />
        {c.unsized}
      </label>
      {parcel.unsized && <Hint className="-mt-2 text-[14px]">{c.unsizedNote}</Hint>}
    </div>
  );
}

const Group = ({ title, note, children }) => (
  <section className="grid gap-4 border-t border-border pt-6 first:border-0 first:pt-0">
    <div className="grid gap-1">
      <h3 className={cn(H3, 'text-[18px]')}>{title}</h3>
      {note && <Hint className="text-[14px]">{note}</Hint>}
    </div>
    {children}
  </section>
);

/**
 * The first step: the two ends of the way in its own order, what is in the parcel, how heavy and how large it is packed. Nothing about the
 * visitor. `state`: what HMV says of this direction's lanes (gift-parcels/season.js seasonAt); `priced`: the ways this page has prices for.
 */
export function ParcelForm({ c: words, lang, parcel, state, priced, heading, onChange, onCountry, onNext }) {
  const c = words.parcel;
  const [isTried, setTried] = useState(false);
  const form = useRef(/** @type {HTMLFormElement | null} */ (null));
  const { way, country, items } = parcel;
  // The lines have no identity of their own, and every control in one shows its state: a line is its place.
  const lines = items.map((_, i) => `line ${i}`);
  const isClosed = country !== '' && requestOf(state, country) === null;
  const errors = isTried ? { ...parcelErrors(parcel), ...(isClosed && { country: 'laneClosed' }) } : {};
  const message = field => words.errors[errors[field]];
  const setItem = (index, patch) => onChange({ items: items.map((item, i) => (i === index ? { ...item, ...patch } : item)) });

  const next = event => {
    event.preventDefault();
    if (!isClosed && !Object.keys(parcelErrors(parcel)).length) {
      onNext();
      return;
    }
    flushSync(() => setTried(true));
    /** @type {HTMLElement | null | undefined} */ (form.current?.querySelector('[aria-invalid="true"], [data-invalid] input'))?.focus();
  };

  const vietnam = (
    <Group key="vn" title={way === 'out' ? c.from : c.to}>
      <FormField id={domId('vn')} label={c.vn[way]} error={message('vn')} className="sm:max-w-[26rem]">
        {aria => <LocalityPicker c={c} id={domId('vn')} country="VN" lang={lang} value={parcel.vn} onChange={vn => onChange({ vn })} placeholder={c.vnHint} {...aria} />}
      </FormField>
      {way === 'in' && <AddressType c={c} parcel={parcel} message={message} onChange={onChange} />}
    </Group>
  );
  const abroad = (
    <Group key="abroad" title={way === 'out' ? c.to : c.from}>
      <Countries c={c} lang={lang} way={way} country={country} state={state} error={message('country')} onChoose={onCountry} />
      <LaneLine c={c} lang={lang} parcel={parcel} state={state} priced={priced} />
      {country && <Abroad c={c} lang={lang} parcel={parcel} outside={words.stopped.reasons.area} message={message} onChange={onChange} />}
      {country && way === 'out' && <AddressType c={c} parcel={parcel} message={message} onChange={onChange} />}
    </Group>
  );
  return (
    <form ref={form} noValidate onSubmit={next} aria-labelledby="step-title" className="grid gap-7">
      <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{words.steps.names.parcel}</h2>
      <div className="grid gap-7">{way === 'out' ? [vietnam, abroad] : [abroad, vietnam]}</div>
      <Group title={c.items} note={c.itemsNote}>
        <ul className="grid gap-4">
          {lines.map((line, i) => <Item key={line} c={c} parcel={parcel} item={items[i]} index={i} message={message} onChange={patch => setItem(i, patch)} onRemove={() => onChange({ items: items.filter((_, other) => other !== i) })} />)}
        </ul>
        {items.length < MAX_ITEMS && (
          <button type="button" onClick={() => onChange({ items: [...items, EMPTY_ITEM] })} className={cn(TEXT_LINK, 'min-h-11 cursor-pointer')}>
            <Plus className="size-4.5" aria-hidden="true" />
            {c.add}
          </button>
        )}
      </Group>
      <Group title={c.purpose} note={c.purposeNote}>
        <OneOf id={domId('purpose')} legend={<span className="sr-only">{c.purpose}</span>} options={PURPOSES.map(id => [id, c.purposes[id]])} value={parcel.purpose} error={message('purpose')} onChange={purpose => onChange({ purpose })} className="sm:grid-cols-2" />
        {parcel.purpose === 'bought' && <Hint className="text-[14px]">{c.bought}</Hint>}
        {parcel.purpose === 'sale' && <Warning>{c.commercial} <Link to={quotePath({ need: 'unsure' })} className={cn(TEXT_LINK, 'text-[14px] underline')}>{c.commercialLink}</Link></Warning>}
      </Group>
      <Group title={c.size} note={c.sizeNote}>
        <Size c={c} parcel={parcel} message={message} onChange={onChange} />
      </Group>
      <Button type="submit" size="pill" className="min-h-13 justify-self-start px-9 text-[16px] max-sm:w-full">
        {c.next[priced.includes(`${way}-${country}`) ? 'priced' : 'check']}
        <ArrowRight aria-hidden="true" />
      </Button>
    </form>
  );
}

function AddressType({ c, parcel, message, onChange }) {
  return (
    <div className="grid gap-2.5">
      <OneOf id={domId('address')} legend={c.address} options={ADDRESSES[parcel.way].map(id => [id, c.addresses[id]])} value={parcel.address} error={message('address')} onChange={address => onChange({ address })} className={cn('grid-cols-2', parcel.way === 'out' ? 'sm:grid-cols-4' : 'sm:grid-cols-3')} />
      {parcel.address === 'box' && <Warning>{c.box}</Warning>}
    </div>
  );
}
