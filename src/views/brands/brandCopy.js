import { ecosystem } from '@/data/ecosystem/ecosystem';

/** The brand's copy in `lang` and the labels every page uses. */
export const brandCopy = (lang, id) => {
  const { brands, labels } = ecosystem(lang);
  return { brand: brands.find(brand => brand.id === id), labels };
};
