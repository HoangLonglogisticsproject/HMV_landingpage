import { notFound } from 'next/navigation';
import { products } from '@/data/hmv';
import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { ProductView } from '@/views/products/ProductView';
import { productMeta } from '@/views/meta';

type Props = Readonly<{ params: Promise<{ id: string }> }>;

// Only the bundled products exist: any other id is answered by the global 404.
export const dynamicParams = false;
export const generateStaticParams = () => products.map(p => ({ id: p.id }));

const productAt = async ({ params }: Props) => {
  const { id } = await params;
  return products.find(p => p.id === id) ?? notFound();
};

export async function generateMetadata(props: Props) {
  const product = await productAt(props);
  return pageMetadata({ lang: 'en', path: `/products/${product.id}`, ...productMeta('en', product) });
}

export default async function Page(props: Props) {
  const product = await productAt(props);
  // Only the cassava page links to articles: no other product depends on the article index.
  const published = product.id === 'dried-cassava-chips' ? await publishedArticleSlugs('en') : undefined;
  return <ProductView lang="en" product={product} published={published} />;
}
