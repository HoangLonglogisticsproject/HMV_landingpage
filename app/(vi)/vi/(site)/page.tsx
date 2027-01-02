import { PARCELS_PATH } from '@/i18n/routes';
import { loadArticleList } from '@/next/content';
import { SeasonEvent } from '@/next/homeEvent';
import { isPageOpen } from '@/next/pageOpen';
import { pageMetadata } from '@/next/seo';
import { HomeView } from '@/views/home/HomeView';
import { homeMeta, siteJsonLd } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/', ...homeMeta('vi') });

export default async function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: siteJsonLd('vi') }} />
      <HomeView lang="vi" articles={await loadArticleList('vi')} parcels={isPageOpen(PARCELS_PATH)} event={hero => <SeasonEvent lang="vi">{hero}</SeasonEvent>} />
    </>
  );
}
