import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CircleCheck, Copy, Hourglass, TriangleAlert } from 'lucide-react';
import { CARD, H2, H3 } from '@/components/common/pageClasses';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { localityLine } from '@/data/logistics/localities';
import { vietnamTime } from '@/features/gift-parcels/season';
import { readRegistration } from '@/lib/inquiry';
import { cn } from '@/lib/utils';
import { STATES } from './contract';
import { countryName, listed, money } from './words';
import { Route } from './Summary';

/** The steps that follow, by what was recorded: nothing here has happened yet. */
function stepsOf(c, { state, choice }) {
  const steps = c.steps[state];
  if (state !== STATES.registered) return [steps.read, steps.answer, steps.decide];
  return [steps.pack, choice.addOns.includes('pickup') ? steps.pickup : steps.bring, steps.weigh, steps.pay];
}

/**
 * The address that shows this registration again: the way beside it, without the campaign or the button that brought its customer here. Its key stays
 * behind the #, which no server and no other site is given.
 */
function LinkBack({ c, held, parcel: { way, country } }) {
  const [isCopied, setCopied] = useState(false);
  const link = `${location.origin}${location.pathname}?${new URLSearchParams({ ...(way === 'in' && { way }), to: country.toLowerCase() })}#${held}`;
  const copy = () => navigator.clipboard?.writeText(link).then(() => setCopied(true), () => setCopied(false));
  return (
    <section aria-labelledby="link-title" className="grid gap-2.5 border-t border-border pt-6">
      <h3 id="link-title" className={H3}>{c.link}</h3>
      <div className="flex flex-wrap gap-2.5">
        <Input readOnly value={link} aria-label={c.link} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 basis-56 text-[14px] text-ink-muted" />
        <Button type="button" variant="outline" size="pill" onClick={copy}><Copy aria-hidden="true" />{c.copy}</Button>
      </div>
      <p className="text-[13.5px] leading-relaxed text-ink-muted"><output className="font-semibold text-brand-dark">{isCopied && `${c.copied}. `}</output>{c.linkNote}</p>
    </section>
  );
}

const Fact = ({ label, children }) => <div className="grid gap-0.5"><dt className="text-[13.5px] text-ink-muted">{label}</dt><dd className="text-[15px] font-semibold text-navy">{children}</dd></div>;

/** What was recorded, as the server tells it: the state, the way, the services and the price the customer agreed to. */
function Recorded({ c: words, lang, view }) {
  const c = words.done;
  const { parcel, choice, total, open } = view;
  const vietnam = localityLine('VN', parcel.vn, lang);
  const abroad = [localityLine(parcel.country, parcel.region, lang), countryName({ ...parcel, place: words.parcel.other }, lang)].filter(Boolean).join(', ');
  const [from, to] = parcel.way === 'out' ? [vietnam, abroad] : [abroad, vietnam];
  const service = [choice.pkg && words.summary.pack(words.service.packages[choice.pkg].name), ...choice.addOns.map(id => words.service.addOns[id].name)].filter(Boolean);
  return (
    <>
      <Route c={words} lang={lang} parcel={{ ...parcel, place: words.parcel.other, city: '', zip: '' }} />
      <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
        <Fact label={c.status}>{c.state[view.state]}</Fact>
        <Fact label={c.created}>{vietnamTime(view.createdAt, lang, true)}</Fact>
        <Fact label={words.summary.from}>{from}</Fact>
        <Fact label={words.summary.to}>{to}</Fact>
        {service.length > 0 && <Fact label={c.services}>{service.join(', ')}</Fact>}
        {choice.speed && <Fact label={words.summary.wish}>{words.confirm.speeds[choice.speed]}</Fact>}
        <Fact label={words.summary.total}>{total === null ? words.summary.waits : money(total, lang)}{open.length > 0 && total !== null && `, ${words.summary.plus(listed(open.map(id => words.service.addOns[id].short), lang))}`}</Fact>
      </dl>
      <section aria-labelledby="next-title" className="grid gap-3.5 border-t border-border pt-6">
        <h3 id="next-title" className={cn(H3, 'text-[18px]')}>{c.next}</h3>
        <ol className="grid gap-3">
          {stepsOf(c, view).map((text, i) => (
            <li key={text} className="grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2.5 text-[15px] leading-relaxed text-ink"><span aria-hidden="true" className="font-display text-[18px] leading-snug font-bold text-brand">{i + 1}</span>{text}</li>
          ))}
        </ol>
      </section>
    </>
  );
}

/**
 * The last step, and what the link to a registration opens: read from the server each time, by its code and key (`held`), so that what it says was
 * recorded is what is there. `onAgain`: another parcel; `isNew`: the one who registered it is still here, with the people they wrote.
 */
export function Registration({ c: words, lang, held, isNew, heading, onAgain }) {
  const c = words.done;
  const [code] = held.split('.');
  const { data: view, isPending, isError, refetch } = useQuery({ queryKey: ['parcel-registration', held], queryFn: () => readRegistration(held), retry: 1, staleTime: Infinity, networkMode: 'always' });
  const title = text => <h2 ref={heading} id="step-title" tabIndex={-1} className={cn(H2, 'outline-none')}>{text}</h2>;
  const box = cn(CARD, 'mx-auto grid w-full max-w-[52rem] gap-6 border-border p-5 shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] sm:p-9');
  if (isPending) return <div className={box}>{title(c.loading)}</div>;
  if (!view) {
    return (
      <div data-registration={isError ? 'unread' : 'missing'} className={box}>
        <div className="flex gap-3.5"><TriangleAlert className="mt-1 size-7 shrink-0 text-amber-700" aria-hidden="true" />{title(isError ? `${c.code}: ${code}` : c.missing)}</div>
        {isError && <p className="text-[15.5px] text-ink">{c.failed}</p>}
        <Button type="button" size="pill" className="justify-self-start" onClick={() => (isError ? void refetch() : onAgain())}>{isError ? words.service.retry : c.start}</Button>
      </div>
    );
  }
  const Icon = view.state === STATES.registered ? CircleCheck : Hourglass;
  return (
    <div data-registration={view.state} className={box}>
      <div className="flex gap-3.5">
        <Icon className="mt-1 size-7 shrink-0 text-brand" aria-hidden="true" />
        <div className="grid gap-1.5">{title(c.title[view.state])}{view.test && <p className="text-[14px] font-semibold text-amber-800">{c.test}</p>}</div>
      </div>
      <div className="grid gap-1.5 rounded-2xl bg-sky px-5 py-4">
        <p className="text-[14px] text-ink-muted">{c.code}</p>
        <p data-code className="font-display text-[clamp(15px,4.9vw,30px)] leading-tight font-extrabold tracking-wide text-navy select-all">{view.reference}</p>
        <p className="text-[14px] leading-relaxed text-ink">{c.codeNote}</p>
      </div>
      <Recorded c={words} lang={lang} view={view} />
      <LinkBack c={c} held={held} parcel={view.parcel} />
      <div className="grid justify-items-start gap-1.5 border-t border-border pt-6">
        <Button type="button" size="pill" onClick={() => onAgain(view.parcel)}>{c.again}</Button>
        {isNew && <p className="text-[13.5px] text-ink-muted">{c.againNote}</p>}
      </div>
    </div>
  );
}
