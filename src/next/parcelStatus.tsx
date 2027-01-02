import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { PARCELS_PATH, STATUS_PATH } from '@/i18n/routes';
import { statusMeta } from '@/views/meta';
import { ParcelStatusView } from '@/views/parcel-status/ParcelStatusView';
import { isIntakeOpen } from './inquiry/intake';
import { openMenu } from './openImports';
import { isPageOpen, isTrial } from './pageOpen';
import { pageMetadata, type Lang } from './seo';

// /parcel-status (/vi/tinh-trang-kien-hang): made at build time, so a changed switch (inquiry/intake.js) needs a deployment, like Contact's.
export function statusRoute(lang: Lang) {
  return {
    metadata: pageMetadata({ lang, path: STATUS_PATH, ...statusMeta(lang) }),
    Page: () => {
      if (!isPageOpen(STATUS_PATH)) notFound();
      return (
        <SiteShell lang={lang} desk={false} {...openMenu()}>
          <ParcelStatusView lang={lang} intake={isIntakeOpen('status', process.env)} trial={isTrial()} parcels={isPageOpen(PARCELS_PATH)} />
        </SiteShell>
      );
    },
  };
}
