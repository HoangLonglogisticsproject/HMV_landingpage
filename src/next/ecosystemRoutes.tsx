import type { ComponentType } from 'react';
import { notFound } from 'next/navigation';
import { CORRIDOR_IDS, ECOSYSTEM_BRAND_IDS, brandPath, corridorPath } from '@/data/ecosystem/architecture';
import { products } from '@/data/hmv';
import { CATALOGUE_SLUG_VI } from '@/i18n/routes';
import { AgriTradeView } from '@/views/brands/AgriTradeView';
import { CommerceNetworkView } from '@/views/brands/CommerceNetworkView';
import { CorridorView } from '@/views/corridors/CorridorView';
import { brandMeta, categoryMeta, corridorMeta, productMeta } from '@/views/meta';
import { CategoryView } from '@/views/products/CategoryView';
import { ProductView } from '@/views/products/ProductView';
import { publishedArticleSlugs } from './content';
import { pageMetadata, type Lang } from './seo';

type Props = Readonly<{ params: Promise<Record<string, string>> }>;
type PageProps = Readonly<{ lang: Lang; id: string }>;

/**
 * The route module of a page per listed id, in `lang`: its static params, metadata and page. `param`: the route's own
 * parameter; `slugOf`: an id's last URL part. Only the listed ids exist (the route file sets `dynamicParams = false`); any
 * other name is the global 404.
 */
function idRoute({ lang, param, ids, slugOf = id => id, path, meta, View }: Readonly<{
  lang: Lang;
  param: string;
  ids: string[];
  slugOf?: (id: string) => string;
  path: (id: string) => string;
  meta: (lang: Lang, id: string) => { title: string; description: string };
  View: ComponentType<PageProps>;
}>) {
  const idAt = async ({ params }: Props) => {
    const slug = (await params)[param];
    return ids.find(id => slugOf(id) === slug) ?? notFound();
  };
  return {
    generateStaticParams: () => ids.map(id => ({ [param]: slugOf(id) })),
    generateMetadata: async (props: Props) => {
      const id = await idAt(props);
      return pageMetadata({ lang, path: path(id), ...meta(lang, id) });
    },
    Page: async (props: Props) => <View lang={lang} id={await idAt(props)} />,
  };
}

// The two brands with their page under /ecosystem; HMV Global Logistics is /logistics and HMV Global Sourcing /trade-solutions.
const BrandPage = ({ lang, id }: PageProps) => (id === 'agri-trade' ? <AgriTradeView lang={lang} /> : <CommerceNetworkView lang={lang} />);
export const brandRoute = (lang: Lang) =>
  idRoute({ lang, param: 'brand', ids: ECOSYSTEM_BRAND_IDS, path: brandPath, meta: brandMeta, View: BrandPage });

export const corridorRoute = (lang: Lang) =>
  idRoute({ lang, param: 'corridor', ids: CORRIDOR_IDS, path: corridorPath, meta: corridorMeta, View: CorridorView });

// The catalogue of HMV Global AgriTrade under /products (/vi/san-pham): one page per product and per product group.
const productAt = (id: string) => products.find(product => product.id === id);

async function CataloguePage({ lang, id }: PageProps) {
  const product = productAt(id);
  // The group pages and the cassava page link to articles: no other product depends on the article index.
  const published = product && id !== 'dried-cassava-chips' ? undefined : await publishedArticleSlugs(lang);
  return product ? <ProductView lang={lang} product={product} published={published} /> : <CategoryView lang={lang} id={id} published={published} />;
}

export const catalogueRoute = (lang: Lang) =>
  idRoute({
    lang,
    param: lang === 'vi' ? 'slug' : 'id',
    ids: Object.keys(CATALOGUE_SLUG_VI),
    slugOf: id => (lang === 'vi' ? CATALOGUE_SLUG_VI[id] : id),
    path: id => `/products/${id}`,
    meta: (locale, id) => (productAt(id) ? productMeta(locale, productAt(id)) : categoryMeta(locale, id)),
    View: CataloguePage,
  });
