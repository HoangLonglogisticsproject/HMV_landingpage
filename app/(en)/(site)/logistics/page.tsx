import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { isPageOpen } from '@/next/pageOpen';
import { pageMetadata } from '@/next/seo';
import { BorderTradeView } from '@/views/brands/BorderTradeView';
import { brandMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/logistics', ...brandMeta('en', 'border-trade') });

export default function Page() {
  return <BorderTradeView lang="en" gifts={isPageOpen(GIFTS_PATH)} parcels={isPageOpen(PARCELS_PATH)} />;
}
