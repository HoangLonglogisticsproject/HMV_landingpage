import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { SourcingView } from '@/views/brands/SourcingView';
import { brandMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/trade-solutions', ...brandMeta('vi', 'sourcing') });

export default async function Page() {
  return <SourcingView lang="vi" published={await publishedArticleSlugs('vi')} />;
}
