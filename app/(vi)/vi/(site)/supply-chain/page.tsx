import { giftEntry } from '@/data/logistics/giftParcels';
import { GIFTS_PATH } from '@/i18n/routes';
import { publishedArticleSlugs } from '@/next/content';
import { isPageOpen } from '@/next/pageOpen';
import { pageMetadata } from '@/next/seo';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView';
import { supplyChainMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/supply-chain', ...supplyChainMeta('vi') });

export default async function Page() {
  return <SupplyChainView lang="vi" published={await publishedArticleSlugs('vi')} gifts={isPageOpen(GIFTS_PATH) ? giftEntry('vi') : undefined} />;
}
