import { INBOUND } from '@/data/logistics/parcelLanes';
import { bothWays } from '@/features/gift-parcels/season';
import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { boardState, giftLanes, inboundEnv, inboundLanes } from '@/next/inquiry/laneBoard';
import { isPageOpen } from '@/next/pageOpen';

export const dynamic = 'force-dynamic';

/**
 * The server's clock and what the site says of the gift lanes now, for a page that is already open (features/gift-parcels: GiftCheck.jsx,
 * HomeEvent.jsx): what its visitors read, and `lanesTab`, whether operations' tab is in service (one word: boardState). Where the page of parcels
 * both ways is open, the same of the lanes to Vietnam: `inbound` and `inboundTab`.
 */
export async function GET() {
  if (!isPageOpen(GIFTS_PATH)) return Response.json({ error: 'not_found' }, { status: 404 });
  const parcels = isPageOpen(PARCELS_PATH);
  const [lanes, back] = await Promise.all([giftLanes(), parcels ? inboundLanes() : INBOUND]);
  const now = Date.now();
  const { out, in: inbound } = bothWays(now, lanes, back);
  const both = parcels && { inbound, inboundTab: boardState(inboundEnv(process.env), back) };
  return Response.json({ now, lanesTab: boardState(process.env, lanes), ...out, ...both }, { headers: { 'cache-control': 'public, max-age=0, s-maxage=5' } });
}
