import { giftEntry } from '@/data/logistics/giftParcels';
import { GIFTS_PATH } from '@/i18n/routes';
import { publishedArticleSlugs } from '@/next/content';
import { isPageOpen } from '@/next/pageOpen';
import { pageMetadata } from '@/next/seo';
import { SupplyChainView } from '@/views/supply-chain/SupplyChainView';
import { supplyChainMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/supply-chain', ...supplyChainMeta('en') });

export default async function Page() {
  return <SupplyChainView lang="en" published={await publishedArticleSlugs('en')} gifts={isPageOpen(GIFTS_PATH) ? giftEntry('en') : undefined} />;
}
