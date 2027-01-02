import { OTHER, destinationName } from '@/data/logistics/destinations';
import { localityLine } from '@/data/logistics/localities';

// How the journey writes what it knows: money, figures, the two ends of the way, the parcel in a line. Pure.
const localeOf = lang => (lang === 'vi' ? 'vi-VN' : 'en-US');

/** An amount in đồng: "1.750.000 ₫", "VND 1,750,000". */
export const money = (amount, lang) => new Intl.NumberFormat(localeOf(lang), { style: 'currency', currency: 'VND', currencyDisplay: lang === 'vi' ? 'symbol' : 'code' }).format(amount);
export const figure = (number, lang) => new Intl.NumberFormat(localeOf(lang), { maximumFractionDigits: 2 }).format(number);
export const listed = (names, lang) => new Intl.ListFormat(lang === 'vi' ? 'vi' : 'en-GB').format(names);

/** The country at the other end, as the page names it; '' until there is one. */
export const countryName = ({ country, place }, lang) => (country === OTHER ? place : destinationName(country, lang));

/** The two ends, in the order of the way: `id`, the country's code; `name`, the country; `place`, the area in it, with its postal code. */
export function endsOf(parcel, lang, vietnam) {
  const { way, country, region, city, zip, vn } = parcel;
  const abroad = { id: country, name: countryName(parcel, lang), place: [localityLine(country, region, lang) || city, zip].filter(Boolean).join(', ') };
  const home = { id: 'VN', name: vietnam, place: localityLine('VN', vn, lang) };
  return way === 'out' ? [home, abroad] : [abroad, home];
}

/** "Quần áo, Đồ cá nhân · 2 kg · 30 × 20 × 20 cm", as far as it is known; `c`: the page's words (data/logistics/parcels.js). */
export function parcelLine({ items, kg, l, w, h }, c) {
  const groups = [...new Set(items.map(({ kind }) => c.parcel.short[kind]).filter(Boolean))].join(', ');
  const isSized = kg && l && w && h;
  return [groups, kg && `${kg} kg`, l && w && h && `${l} × ${w} × ${h} cm`, groups && !isSized && c.summary.unknownSize].filter(Boolean).join(' · ');
}
