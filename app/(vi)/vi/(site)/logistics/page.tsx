import { pageMetadata } from '@/next/seo';
import { BorderTradeView } from '@/views/brands/BorderTradeView';
import { brandMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/logistics', ...brandMeta('vi', 'border-trade') });

export default function Page() {
  return <BorderTradeView lang="vi" />;
}
