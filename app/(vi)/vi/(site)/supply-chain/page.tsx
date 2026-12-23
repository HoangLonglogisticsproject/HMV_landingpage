import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView';
import { supplyChainMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/supply-chain', ...supplyChainMeta('vi') });

export default async function Page() {
  return <SupplyChainView lang="vi" published={await publishedArticleSlugs('vi')} />;
}
