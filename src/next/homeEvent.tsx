import { unstable_cache } from 'next/cache';
import type { ReactNode } from 'react';
import { giftEvent } from '@/data/logistics/giftCampaign';
import { LANES, SEASON } from '@/data/logistics/giftSeason';
import { INBOUND } from '@/data/logistics/parcelLanes';
import { HomeEvent } from '@/features/gift-parcels/HomeEvent';
import { bothWays, instant, isCampaign } from '@/features/gift-parcels/season';
import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { giftLanes, inboundLanes } from './inquiry/laneBoard';
import { giftPhoto } from './giftMedia';
import { isPageOpen } from './pageOpen';
import type { Lang } from './seo';

/** The lanes for a page that is not made on each request; asking for them has that page made again once they are a minute old. */
const recentLanes = unstable_cache(() => giftLanes(), ['gift-lanes', JSON.stringify(LANES)], { revalidate: 60 });
const recentInbound = unstable_cache(() => inboundLanes(), ['inbound-lanes', JSON.stringify(INBOUND)], { revalidate: 60 });

/**
 * The season's campaign above the homepage's hero (its children, told whether something stands above them), once the gift page is published (pageOpen.ts) and while the season lasts. The homepage stays a page
 * made ahead: again at most every minute during the season, never outside it, when nothing is asked here. Nothing in it may tell when
 * it was made: Vercel counts a write for every page that comes out different, and none for the same one.
 */
export async function SeasonEvent({ lang, children }: Readonly<{ lang: Lang; children: (below: boolean) => ReactNode }>) {
  const parcels = isPageOpen(PARCELS_PATH);
  const sayOf = (lanes: object, back: object) => {
    const { out, in: inbound } = bothWays(Date.now(), lanes, back);
    return parcels ? { ...out, inbound } : out;
  };
  if (!isPageOpen(GIFTS_PATH) || !isCampaign(sayOf(LANES, INBOUND))) return children(false);
  const state = sayOf(await recentLanes(), parcels ? await recentInbound() : INBOUND);
  return isCampaign(state) ? <HomeEvent lang={lang} c={giftEvent(lang)} ends={instant(SEASON.endsAt)} state={state} photo={giftPhoto(true)} parcels={parcels}>{children(true)}</HomeEvent> : children(false);
}
/** What the homepage puts above its hero, in a language (HomeView.jsx `event`). */
export const seasonEvent = (lang: Lang) => (hero: (below: boolean) => ReactNode) => <SeasonEvent lang={lang}>{hero}</SeasonEvent>;
