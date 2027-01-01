import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { ENTRIES } from '@/features/gift-parcels/contract';
import { namedOf, seasonAt } from '@/features/gift-parcels/season';
import { ASKS, ROLES } from '@/features/gift-parcels/rules';
import { DESTINATION_IDS, OTHER } from '@/data/logistics/destinations';
import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView';
import { giftsMeta } from '@/views/meta';
import { isIntakeOpen } from './inquiry/intake';
import { giftLanes, hasLaneBoard } from './inquiry/laneBoard';
import { giftPhoto } from './giftMedia';
import { shareImage } from './media';
import { openMenu } from './openImports';
import { isPageOpen, isTrial } from './pageOpen';
import { pageMetadata, type Lang } from './seo';

// /send-gifts-from-vietnam (/vi/gui-qua-tu-viet-nam). Reading the query makes the page render on each request, never from a
// cache: the Tết wording ends at its minute, in the text and in the metadata alike.
type Query = Record<string, string | string[] | undefined>;
type Props = Readonly<{ searchParams: Promise<Query> }>;

/** A lane as operations would confirm it, for a review address only: the page says that it is an example. */
const said = { cutoff: '2027-01-20T17:00:00+07:00', yearRound: false, waitlist: false, updatedBy: 'review', updatedAt: '2026-12-01T00:00:00+07:00' };
/** What each word of a review address makes of a lane. */
const TRIED: Record<string, object> = {
  open: { status: 'open' },
  full: { status: 'full' },
  late: { status: 'open', cutoff: '2026-12-01T00:00:00+07:00' },
  closed: { status: 'closed' },
};

const listed = (value: Query[string], known: string[]) => {
  const names = new Set(String(value ?? '').toUpperCase().split(','));
  return known.find(id => names.has(id.toUpperCase())) ?? '';
};

/**
 * The page's clock and lanes. A review copy can be opened at another time (`?at=2027-02-06T00:00`, Vietnam time) and with lanes as
 * operations may set them (`?open=US&full=CA`, or `late`, `closed`; `&regular=US` with the ordinary service confirmed, `&waitlist=CA` with a
 * list for after Tết), to see what customers will see. The public site ignores all seven.
 */
async function situation(query: Query) {
  const confirmed = await giftLanes();
  if (!isTrial()) return { now: Date.now(), live: true, lanes: confirmed, tried: false };
  const at = Date.parse(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(query.at)) ? `${query.at}:00+07:00` : '');
  const live = Number.isNaN(at);
  const names = (value: Query[string]) => String(value ?? '').toUpperCase().split(',');
  const asked = (id: string) => Object.keys(TRIED).find(state => names(query[state]).includes(id));
  const lanes = Object.fromEntries(Object.entries(confirmed as Record<string, object>).map(([id, lane]) => {
    const state = asked(id);
    const also = { yearRound: names(query.regular).includes(id), waitlist: names(query.waitlist).includes(id) };
    if (!state && !also.yearRound) return [id, lane];
    return [id, { ...lane, ...said, ...TRIED[state ?? ''], ...also }];
  }));
  return { now: live ? Date.now() : at, live, lanes, tried: Object.keys(confirmed).some(id => asked(id) || names(query.regular).includes(id)) };
}

export function giftsRoute(lang: Lang) {
  return {
    generateMetadata: async ({ searchParams }: Props) => {
      if (!isPageOpen(GIFTS_PATH)) notFound();
      const { now, lanes } = await situation(await searchParams);
      const state = seasonAt(now, { lanes });
      const { season } = state;
      const meta = giftsMeta(lang, season, namedOf(state, lanes));
      // A shared link is kept by Facebook and Zalo as it was: the season's picture never stands for the rest of the year.
      return pageMetadata({ lang, path: GIFTS_PATH, ...meta, image: shareImage(season ? 'gifts/share-tet.jpg' : 'gifts/share-regular.jpg', meta.title) });
    },
    Page: async ({ searchParams }: Props) => {
      const query = await searchParams;
      if (!isPageOpen(GIFTS_PATH)) notFound();
      // What the visitor's link was about: chosen for them in the short form, where they see it first; beside the choice in the check of each item.
      const hint = { route: listed(query.to, [...DESTINATION_IDS, OTHER]), role: listed(query.as, ROLES), ask: listed(query.ask, ASKS), from: listed(query.from, Object.keys(ENTRIES)) };
      const at = await situation(query);
      return (
        <SiteShell lang={lang} desk={false} {...openMenu()}>
          <GiftParcelsView lang={lang} {...at} hint={hint} trial={isTrial()} watch={hasLaneBoard(process.env)} intake={isIntakeOpen('gift', process.env)} photo={giftPhoto(seasonAt(at.now, { lanes: at.lanes }).season)} parcels={isPageOpen(PARCELS_PATH)} />
        </SiteShell>
      );
    },
  };
}
