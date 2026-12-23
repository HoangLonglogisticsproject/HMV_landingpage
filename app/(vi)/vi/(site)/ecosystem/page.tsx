import { pageMetadata } from '@/next/seo';
import { EcosystemView } from '@/views/ecosystem/EcosystemView';
import { ecosystemMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'vi', path: '/ecosystem', ...ecosystemMeta('vi') });

export default function Page() {
  return <EcosystemView lang="vi" />;
}
