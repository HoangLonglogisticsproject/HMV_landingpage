import { seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH } from '@/i18n/routes';
import { boardState, giftLanes } from '@/next/inquiry/laneBoard';
import { isPageOpen } from '@/next/pageOpen';

export const dynamic = 'force-dynamic';

/**
 * The server's clock and what the site says of the gift lanes now, for a page that is already open (features/gift-parcels: GiftCheck.jsx,
 * HomeEvent.jsx): what its visitors read, and `lanesTab`, whether operations' tab is in service (one word: boardState).
 */
export async function GET() {
  if (!isPageOpen(GIFTS_PATH)) return Response.json({ error: 'not_found' }, { status: 404 });
  const lanes = await giftLanes();
  const now = Date.now();
  return Response.json({ now, lanesTab: boardState(process.env, lanes), ...seasonAt(now, { lanes }) }, { headers: { 'cache-control': 'public, max-age=0, s-maxage=5' } });
}
