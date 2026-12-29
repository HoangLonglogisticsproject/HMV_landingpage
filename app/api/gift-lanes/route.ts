import { seasonAt } from '@/features/gift-parcels/season';
import { GIFTS_PATH } from '@/i18n/routes';
import { giftLanes } from '@/next/inquiry/laneBoard';
import { isPageOpen } from '@/next/pageOpen';

export const dynamic = 'force-dynamic';

/** What each gift lane takes now, for a page that is already open (features/gift-parcels/GiftCheck.jsx): the states its visitors read, nothing else. */
export async function GET() {
  if (!isPageOpen(GIFTS_PATH)) return Response.json({ error: 'not_found' }, { status: 404 });
  const { lanes } = seasonAt(Date.now(), { lanes: await giftLanes() });
  return Response.json({ lanes }, { headers: { 'cache-control': 'public, max-age=0, s-maxage=5' } });
}
