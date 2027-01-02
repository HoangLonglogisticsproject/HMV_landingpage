import { Clock3, MapPin } from 'lucide-react';
import { openingOf, pointsFor } from './opening';

/** A day of Vietnam's calendar, as the page writes it: "thứ Hai, 4/1", "Monday 4 January". */
const dayIn = (lang, options) => new Intl.DateTimeFormat(lang === 'vi' ? 'vi-VN' : 'en-GB', { timeZone: 'UTC', ...options });
const weekdays = lang => {
  const { format } = dayIn(lang, { weekday: 'long' });
  // 2027-01-03 is a Sunday, the day 0 of every line of hours.
  return day => format(Date.UTC(2027, 0, 3 + day));
};

/**
 * Where HMV takes parcels, when each point is open, and what to bring: what spares both sides a call. `points` and `closed`: data/logistics/handover.js, in
 * the page's language; `area`: the sender's, whose own point comes first; `now`: the page's clock; `trial`: the addresses are examples.
 */
export function Handover({ c, lang, points, closed, area, now, trial }) {
  const nameOf = weekdays(lang);
  const dated = dayIn(lang, { weekday: 'long', day: 'numeric', month: 'numeric' });
  const short = dayIn(lang, { day: 'numeric', month: 'numeric', year: 'numeric' });
  const stateOf = point => {
    const next = openingOf(point, closed, now);
    if (!next) return c.unknown;
    return next.isOpen ? c.open(next.to) : c.next(next.from, dated.format(new Date(next.day)));
  };
  const coming = closed.filter(({ until }) => Date.parse(until) >= now);
  return (
    <div data-handover className="grid gap-3.5">
      <ul className="grid gap-3 sm:grid-cols-2">
        {pointsFor({ points }, area).map(point => (
          <li key={point.id} data-point={point.id} className="grid content-start gap-1.5 rounded-xl border border-border px-4 py-3.5 text-[14px] leading-snug text-ink">
            <strong className="flex gap-2 text-[15px] font-semibold text-navy"><MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />{point.name}</strong>
            <span>{point.address}</span>
            <span className="flex gap-2 font-medium text-brand-dark"><Clock3 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />{stateOf(point)}</span>
            {point.hours.map(({ days, from, to }) => <span key={days[0]} className="text-ink-muted">{c.hours([...new Set([days[0], days.at(-1)])].map(nameOf).join(' – '), from, to)}</span>)}
          </li>
        ))}
      </ul>
      {coming.map(({ from, until }) => <p key={from} className="text-[14px] font-medium text-amber-800">{c.closed(...[from, until].map(day => short.format(new Date(day))))}</p>)}
      <p className="text-[14px] leading-relaxed text-ink-muted">{c.bring}{trial && <span className="font-medium text-amber-800"> {c.example}</span>}</p>
    </div>
  );
}
