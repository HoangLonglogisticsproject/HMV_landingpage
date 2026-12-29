import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { seasonAt } from '@/features/gift-parcels/season';
import { ROLES, ROUTES } from '@/features/gift-parcels/rules';
import { GIFTS_PATH } from '@/i18n/routes';
import { GIFT_PHOTO, GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView';
import { giftsMeta } from '@/views/meta';
import { isIntakeOpen } from './inquiry/intake';
import { giftLanes, hasLaneBoard } from './inquiry/laneBoard';
import { hasMedia, shareImage } from './media';
import { isPageOpen, isTrial } from './pageOpen';
import { pageMetadata, type Lang } from './seo';

// /send-gifts-from-vietnam (/vi/gui-qua-tu-viet-nam). Reading the query makes the page render on each request, never from a
// cache: the Tết wording ends at its minute, in the text and in the metadata alike.
type Query = Record<string, string | string[] | undefined>;
type Props = Readonly<{ searchParams: Promise<Query> }>;

/** A lane as operations would confirm it, for a review address only: the page says that it is an example. */
const said = { cutoff: '2027-01-20T17:00:00+07:00', yearRound: true, waitlist: false, updatedBy: 'review', updatedAt: '2026-12-01T00:00:00+07:00' };
/** What each word of a review address makes of a lane. */
const TRIED: Record<string, object> = {
  open: { ...said, status: 'open' },
  full: { ...said, status: 'full' },
  late: { ...said, status: 'open', cutoff: '2026-12-01T00:00:00+07:00' },
  closed: { ...said, status: 'closed' },
};

const listed = (value: Query[string], known: string[]) => {
  const names = new Set(String(value ?? '').toUpperCase().split(','));
  return known.find(id => names.has(id.toUpperCase())) ?? '';
};

/**
 * The page's clock and lanes. A review copy can be opened at another time (`?at=2027-02-06T00:00`, Vietnam time) and with lanes as
 * operations may set them (`?open=US&full=AU&late=CA`, or `closed`; `&waitlist=AU` with a list for after Tết), to see what customers will
 * see. The public site ignores all six.
 */
async function situation(query: Query) {
  const confirmed = await giftLanes();
  if (!isTrial()) return { now: Date.now(), live: true, lanes: confirmed, tried: false };
  const at = Date.parse(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(query.at)) ? `${query.at}:00+07:00` : '');
  const live = Number.isNaN(at);
  const names = (value: Query[string]) => String(value ?? '').toUpperCase().split(',');
  const asked = (id: string) => Object.keys(TRIED).find(state => names(query[state]).includes(id));
  const lanes = Object.fromEntries(Object.entries(confirmed).map(([id, lane]) => {
    const state = asked(id);
    return [id, state ? { ...lane, ...TRIED[state], waitlist: names(query.waitlist).includes(id) } : lane];
  }));
  return { now: live ? Date.now() : at, live, lanes, tried: ROUTES.some(asked) };
}

export function giftsRoute(lang: Lang) {
  return {
    generateMetadata: async ({ searchParams }: Props) => {
      if (!isPageOpen(GIFTS_PATH)) notFound();
      const { now, lanes } = await situation(await searchParams);
      const meta = giftsMeta(lang, seasonAt(now, { lanes }).season);
      return pageMetadata({ lang, path: GIFTS_PATH, ...meta, image: shareImage('gifts/share.jpg', meta.title) });
    },
    Page: async ({ searchParams }: Props) => {
      const query = await searchParams;
      if (!isPageOpen(GIFTS_PATH)) notFound();
      // What the post the visitor comes from was about: shown beside the choice, never chosen for them.
      const hint = { route: listed(query.to, ROUTES), role: listed(query.as, ROLES) };
      return (
        <SiteShell lang={lang} desk={false}>
          <GiftParcelsView lang={lang} {...await situation(query)} hint={hint} trial={isTrial()} watch={hasLaneBoard(process.env)} intake={isIntakeOpen('gift', process.env)} illustrated={hasMedia([GIFT_PHOTO])} />
        </SiteShell>
      );
    },
  };
}
