import { SearchPicker } from '@/components/common/SearchPicker';
import { OTHER, destinationName, searchDestinations } from '@/data/logistics/destinations';
import { pickerWords } from '@/data/logistics/giftCampaign';

/**
 * Where a parcel goes: every country and territory, found in either language, by the names people use and without accents, and "somewhere else"
 * at the end. `value`: a code, OTHER or ''; the rest as in SearchPicker.
 * @param {{ id: string, lang: string, value: string, onChange: (value: string) => void, className?: string, [prop: string]: any }} props
 */
export function DestinationPicker({ lang, ...props }) {
  const c = pickerWords(lang);
  return <SearchPicker {...props} search={query => searchDestinations(query, lang)} nameOf={code => (code === OTHER ? c.other : destinationName(code, lang))} placeholder={c.placeholder} none={c.none} last={OTHER} />;
}
