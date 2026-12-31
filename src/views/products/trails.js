import { brandName, brandPath } from '@/data/ecosystem/architecture';
import { catalogueCopy, categoryOf, productCategories } from '@/data/productCategories';
import { CATALOGUE_PATH } from '@/i18n/routes';

// Where a catalogue page sits under HMV Global AgriTrade, for its breadcrumbs.

/** HMV Global AgriTrade › Products, then the group (`categoryId`) and whatever follows it. */
export function catalogueTrail(lang, categoryId, ...rest) {
  const category = productCategories(lang).find(({ id }) => id === categoryId);
  return [
    { name: brandName('agri-trade'), path: brandPath('agri-trade') },
    { name: catalogueCopy(lang).name, path: CATALOGUE_PATH },
    ...(category ? [{ name: category.name, path: `/products/${category.id}` }] : []),
    ...rest,
  ];
}

/** The trail of a product's page; `segment`: { name, path } of a buyer-segment page under it. */
export const productTrail = (lang, product, segment) =>
  catalogueTrail(lang, categoryOf(product.id), { name: product[lang], path: `/products/${product.id}` }, ...(segment ? [segment] : []));
