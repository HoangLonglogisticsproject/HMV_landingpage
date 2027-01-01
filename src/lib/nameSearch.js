// Finding a place by the names people use for it, with or without accents (data/logistics/destinations.js, localities.js). Pure.

/** Letters and digits without accents or case, words one space apart: "Hàn Quốc" is `han quoc`, "U.S." is `us`. */
export const plain = text => String(text ?? '').normalize('NFD').replaceAll(/\p{M}/gu, '').replaceAll(/đ/gi, 'd').toLowerCase().replaceAll('.', '').replaceAll(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** The same with its accents: "Mỹ" is not "My", "Áo" is not "ao". */
export const accented = text => String(text ?? '').normalize('NFC').toLowerCase().replaceAll('.', '').replaceAll(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** What a place is found by: every name people give it, in any language. */
export const findable = names => ({ names: names.map(accented), words: [...new Set(names.map(plain))] });

/** How well a place answers `typed`, the lowest first; Infinity: not at all. */
function distance({ id, words, names }, typed, exact) {
  if (names.includes(exact)) return 0;
  if (words.includes(typed)) return 1;
  if (words.some(word => word.startsWith(typed))) return 2;
  if (id.toLowerCase() === typed) return 3;
  return words.some(word => word.includes(` ${typed}`)) ? 4 : Number.POSITIVE_INFINITY;
}

/** The ids of `places` that answer what was typed, the closest first and then in their own order; all of them for nothing. */
export function searchNames(places, query) {
  const typed = plain(query);
  if (!typed) return places.map(({ id }) => id);
  const exact = accented(query);
  return places.map(place => ({ id: place.id, far: distance(place, typed, exact) })).filter(({ far }) => far < Number.POSITIVE_INFINITY)
    .sort((a, b) => a.far - b.far).map(({ id }) => id);
}

/** The ids of `places` whose name stands in a longer text, such as a whole address. The one written last comes first: an address ends with its province or state. */
export function namesIn(places, text) {
  const typed = ` ${plain(text)} `;
  return places.map(({ id, words }) => ({ id, at: Math.max(...words.map(word => typed.lastIndexOf(` ${word} `))) })).filter(({ at }) => at >= 0)
    .sort((a, b) => b.at - a.at).map(({ id }) => id);
}
