import { loadArticleList } from '@/next/content';
import { SeasonEvent } from '@/next/homeEvent';
import { pageMetadata } from '@/next/seo';
import { HomeView } from '@/views/home/HomeView';
import { homeMeta, siteJsonLd } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/', ...homeMeta('en') });

export default async function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd('en') }} />
      <HomeView lang="en" articles={await loadArticleList('en')} event={hero => <SeasonEvent lang="en">{hero}</SeasonEvent>} />
    </>
  );
}
