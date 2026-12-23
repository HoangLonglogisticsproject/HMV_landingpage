import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { WIDTH } from '@/components/common/pageClasses';
import { baseUrl } from '@/data/hmv';
import { categoryOf, productCategories } from '@/data/productCategories';
import { productPhotos } from '@/data/productPhotos';
import { absoluteUrl } from '@/i18n/absoluteUrl';
import { jsonLd } from '@/lib/jsonLd';
import { cn } from '@/lib/utils';

// What the product pages share: the breadcrumb bar (its trail: trails.js) and the structured data.

/** The trail as a bar of its own, above a product page that has its own hero; on a phone in the gap under the header. */
export function TrailBar({ lang, trail }) {
  return <Breadcrumbs lang={lang} trail={trail} className={cn(WIDTH, 'max-sm:-mt-5 sm:pb-4')} />;
}

/**
 * schema.org Product of a product page: its name, description, photograph and group. No price, offer, review, rating,
 * origin or certification: the page states none as a fact of every lot.
 */
export function ProductJsonLd({ lang, product, description, path = `/products/${product.id}` }) {
  const category = productCategories(lang).find(({ id }) => id === categoryOf(product.id));
  const data = {
    '@type': 'Product',
    name: product[lang],
    description,
    category: category.name,
    image: new URL(productPhotos[product.id].src, baseUrl).href,
    url: absoluteUrl(path, lang),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />;
}
