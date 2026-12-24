import { publishedArticleSlugs } from '@/next/content';
import { pageMetadata } from '@/next/seo';
import { SourcingView } from '@/views/brands/SourcingView';
import { brandMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/trade-solutions', ...brandMeta('en', 'sourcing') });

export default async function Page() {
  return <SourcingView lang="en" published={await publishedArticleSlugs('en')} />;
}
