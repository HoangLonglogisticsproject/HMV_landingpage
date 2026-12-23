import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView';
import { supplyChainMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/supply-chain', ...supplyChainMeta('en') });

export default async function Page() {
  return <SupplyChainView lang="en" published={await publishedArticleSlugs('en')} />;
}
