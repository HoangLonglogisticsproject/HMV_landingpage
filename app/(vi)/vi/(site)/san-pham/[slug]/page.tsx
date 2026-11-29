import { notFound } from 'next/navigation';
import { products } from '@/data/hmv';
import { PRODUCT_SLUG_VI } from '@/i18n/routes';
import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { ProductView } from '@/views/products/ProductView';
import { productMeta } from '@/views/meta';

type Props = Readonly<{ params: Promise<{ slug: string }> }>;

// Only the bundled products exist: any other slug is answered by the global 404.
export const dynamicParams = false;
export const generateStaticParams = () => products.map(p => ({ slug: PRODUCT_SLUG_VI[p.id] }));

const productAt = async ({ params }: Props) => {
  const { slug } = await params;
  return products.find(p => PRODUCT_SLUG_VI[p.id] === slug) ?? notFound();
};

export async function generateMetadata(props: Props) {
  const product = await productAt(props);
  return pageMetadata({ lang: 'vi', path: `/products/${product.id}`, ...productMeta('vi', product) });
}

export default async function Page(props: Props) {
  const product = await productAt(props);
  // Only the cassava page links to articles: no other product depends on the article index.
  const published = product.id === 'dried-cassava-chips' ? await publishedArticleSlugs('vi') : undefined;
  return <ProductView lang="vi" product={product} published={published} />;
}
