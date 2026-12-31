const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

// The status as people write it. Every product can be asked for in either, so these words narrow nothing; they are answered apart (asksStatus).
const STATUS = 'Non-GMO nongmo GMO-free GM GMO không ko biến đổi gen genetically modified';

/** Whether every word of `query` is somewhere in what a product is found by, accents and case aside ("dau nanh", "bap"). */
export function matches(item, query) {
  const text = fold(`${item.words} ${STATUS} US USA American Mỹ Hoa Kỳ`);
  return fold(query).split(/\s+/).every(word => text.includes(word));
}

/** Whether `query` asks for a genetically modified status, in Vietnamese or English: its answer is what the status needs, not a product that has it. */
export const asksStatus = query => /\bgmo?\b|nongmo|bien doi|genetic/.test(fold(query));
