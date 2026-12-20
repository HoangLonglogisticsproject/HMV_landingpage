import { pageMetadata } from '@/next/seo';
import { CorridorsView } from '@/views/corridors/CorridorsView';
import { corridorsMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/corridors', ...corridorsMeta('vi') });

export default function Page() {
  return <CorridorsView lang="vi" />;
}
