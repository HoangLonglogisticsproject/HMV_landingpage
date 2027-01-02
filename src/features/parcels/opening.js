import { vietnamDay } from '@/features/gift-parcels/season';

// When a point where HMV takes parcels is open (data/logistics/handover.js), by Vietnam's calendar and clock. Pure.
const DAY = 86_400_000;
/** As far ahead as a next opening is looked for; longer than any holiday. */
const DAYS = 30;

/** The hours a point takes parcels next, as of `now` (milliseconds): `isOpen`, already; `day`, as YYYY-MM-DD; `from` and `to`. Null when nobody knows. */
export function openingOf({ hours }, closed, now) {
  for (let i = 0; i < DAYS; i++) {
    const day = vietnamDay(now + i * DAY);
    const line = hours.find(({ days }) => days.includes(new Date(day).getUTCDay()));
    const isHoliday = closed.some(({ from, until }) => from <= day && day <= until);
    const at = time => Date.parse(`${day}T${time}:00+07:00`);
    if (line && !isHoliday && now < at(line.to)) return { isOpen: now >= at(line.from), day, from: line.from, to: line.to };
  }
  return null;
}

/** The points, the one in the sender's own area first. */
export const pointsFor = ({ points }, area) => [...points].sort((a, b) => Number(b.area === area) - Number(a.area === area));
