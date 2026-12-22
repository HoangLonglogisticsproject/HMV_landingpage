import { pageMetadata } from '@/next/seo';
import { StrategicProjectsView } from '@/views/about/StrategicProjectsView';
import { strategicProjectsMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/about/strategic-projects', ...strategicProjectsMeta('en') });

export default function Page() {
  return <StrategicProjectsView lang="en" />;
}
