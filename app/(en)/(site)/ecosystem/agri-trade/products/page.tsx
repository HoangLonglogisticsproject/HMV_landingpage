import { CATALOGUE_PATH } from '@/i18n/routes';
import { openImports } from '@/next/ecosystemRoutes';
import { pageMetadata } from '@/next/seo';
import { CatalogView } from '@/views/products/CatalogView';
import { catalogueMeta } from '@/views/meta';

export const metadata = pageMetadata({ lang: 'en', path: CATALOGUE_PATH, ...catalogueMeta('en') });

export default function Page() {
  return <CatalogView lang="en" imports={openImports()} />;
}
