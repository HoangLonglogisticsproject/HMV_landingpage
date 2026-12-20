import { pageMetadata } from '@/next/seo';
import { EcosystemView } from '@/views/ecosystem/EcosystemView';
import { ecosystemMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: '/ecosystem', ...ecosystemMeta('en') });

export default function Page() {
  return <EcosystemView lang="en" />;
}
