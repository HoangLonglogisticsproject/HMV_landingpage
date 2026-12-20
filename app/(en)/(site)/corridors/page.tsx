import { pageMetadata } from '@/next/seo';
import { CorridorsView } from '@/views/corridors/CorridorsView';
import { corridorsMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/corridors', ...corridorsMeta('en') });

export default function Page() {
  return <CorridorsView lang="en" />;
}
