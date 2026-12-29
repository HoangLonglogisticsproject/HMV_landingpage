const fold = text => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd');

/** Whether every word of `query` is somewhere in what the page says of a product, accents and case aside ("dau nanh", "bap"). */
export function matches(item, query) {
  const text = fold([item.name, item.text, item.words, 'Non-GMO GMO US USA Mỹ Hoa Kỳ', ...item.uses.flatMap(use => [use.name, use.app])].join(' '));
  return fold(query).split(/\s+/).every(word => text.includes(word));
}
