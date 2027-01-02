import { PARCELS_PATH } from '@/i18n/routes';
import { loadArticleList } from '@/next/content';
import { SeasonEvent } from '@/next/homeEvent';
import { isPageOpen } from '@/next/pageOpen';
import { pageMetadata } from '@/next/seo';
import { HomeView } from '@/views/home/HomeView';
import { homeMeta, siteJsonLd } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/', ...homeMeta('en') });

export default async function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd('en') }} />
      <HomeView lang="en" articles={await loadArticleList('en')} parcels={isPageOpen(PARCELS_PATH)} event={hero => <SeasonEvent lang="en">{hero}</SeasonEvent>} />
    </>
  );
}
