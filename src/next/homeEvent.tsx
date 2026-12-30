import { unstable_cache } from 'next/cache';
import type { ReactNode } from 'react';
import { giftEvent } from '@/data/logistics/giftParcels';
import { LANES, SEASON } from '@/data/logistics/giftSeason';
import { HomeEvent } from '@/features/gift-parcels/HomeEvent';
import { instant, seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH } from '@/i18n/routes';
import { giftLanes } from './inquiry/laneBoard';
import { giftPhoto } from './giftMedia';
import { isPageOpen } from './pageOpen';
import type { Lang } from './seo';

/** The lanes for a page that is not made on each request; asking for them has that page made again once they are five minutes old. */
const recentLanes = unstable_cache(() => giftLanes(), ['gift-lanes', JSON.stringify(LANES)], { revalidate: 300 });

/**
 * The season's event above the homepage's hero (its children), once the gift page is published (pageOpen.ts) and while the season lasts. The homepage stays a page
 * made ahead: again at most every five minutes during the season, never outside it, when nothing is asked here. Nothing in it may tell when
 * it was made: Vercel counts a write for every page that comes out different, and none for the same one.
 */
export async function SeasonEvent({ lang, children }: Readonly<{ lang: Lang; children: ReactNode }>) {
  if (!isPageOpen(GIFTS_PATH) || !seasonAt(Date.now()).season) return children;
  const lanes = await recentLanes();
  const state = seasonAt(Date.now(), { lanes });
  return state.season ? <HomeEvent lang={lang} c={giftEvent(lang)} ends={instant(SEASON.endsAt)} state={state} photo={giftPhoto(true)}>{children}</HomeEvent> : children;
}
