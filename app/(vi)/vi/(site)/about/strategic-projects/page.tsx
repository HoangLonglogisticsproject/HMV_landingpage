import { pageMetadata } from '@/next/seo';
import { StrategicProjectsView } from '@/views/about/StrategicProjectsView';
import { strategicProjectsMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/about/strategic-projects', ...strategicProjectsMeta('vi') });

export default function Page() {
  return <StrategicProjectsView lang="vi" />;
}
