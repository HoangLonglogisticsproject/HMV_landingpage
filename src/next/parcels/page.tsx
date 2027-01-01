import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { resolve } from '@/data/localized.js';
import { HANDOVER, HANDOVER_SAMPLE } from '@/data/logistics/handover';
import { PARCELS_PATH } from '@/i18n/routes';
import { parcelsMeta } from '@/views/meta';
import { ParcelsView } from '@/views/parcels/ParcelsView';
import { openMenu } from '../openImports';
import { isPageOpen, isTrial } from '../pageOpen';
import { pageMetadata, type Lang } from '../seo';
import { tariffsOf } from './service';
import { situationOf } from './situation';
import { storeOf } from './store';
import { waysPriced } from './tariff';

type Props = Readonly<{ searchParams: Promise<Record<string, string | string[] | undefined>> }>;

// /international-parcels (/vi/gui-hang-quoc-te): made on each request, because the lanes of both directions are operations' word of this minute
// (situation.js). What a parcel costs is never in the page: it is asked for with the parcel (service.js).
export function parcelsRoute(lang: Lang) {
  return {
    generateMetadata: () => {
      if (!isPageOpen(PARCELS_PATH)) notFound();
      return pageMetadata({ lang, path: PARCELS_PATH, ...parcelsMeta(lang) });
    },
    Page: async ({ searchParams }: Props) => {
      const query = await searchParams;
      if (!isPageOpen(PARCELS_PATH)) notFound();
      const { now, states } = await situationOf(query);
      const handover = { ...resolve(isTrial() ? HANDOVER_SAMPLE : HANDOVER, lang), now };
      return (
        <SiteShell lang={lang} desk={false} {...openMenu()}>
          <ParcelsView lang={lang} states={states} priced={waysPriced(tariffsOf(process.env), now)} trial={isTrial()} intake={storeOf(process.env) !== null} handover={handover} />
        </SiteShell>
      );
    },
  };
}
