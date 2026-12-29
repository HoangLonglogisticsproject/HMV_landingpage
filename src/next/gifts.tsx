import { notFound } from 'next/navigation';
import { SiteShell } from '@/components/layout/SiteShell';
import { LANES } from '@/data/logistics/giftSeason';
import { seasonAt } from '@/features/gift-parcels/season';
import { ROLES, ROUTES } from '@/features/gift-parcels/rules';
import { GIFTS_PATH } from '@/i18n/routes';
import { GIFT_PHOTO, GiftParcelsView } from '@/views/gift-parcels/GiftParcelsView';
import { giftsMeta } from '@/views/meta';
import { isIntakeOpen } from './inquiry/intake';
import { hasMedia } from './media';
import { isPageOpen, isTrial } from './pageOpen';
import { pageMetadata, type Lang } from './seo';

// /send-gifts-from-vietnam (/vi/gui-qua-tu-viet-nam). Reading the query makes the page render on each request, never from a
// cache: the Tết wording ends at its minute, in the text and in the metadata alike.
type Query = Record<string, string | string[] | undefined>;
type Props = Readonly<{ searchParams: Promise<Query> }>;

const said = { updatedBy: 'review', updatedAt: 'review', yearRound: true };
/** What each word of a review address makes of a lane. */
const TRIED: Record<string, object> = {
  open: { ...said, status: 'open' },
  full: { ...said, status: 'full' },
  late: { ...said, status: 'open', cutoff: '2026-01-01T00:00:00+07:00' },
  closed: { status: 'closed' },
};

const listed = (value: Query[string], known: string[]) => {
  const names = String(value ?? '').toUpperCase().split(',');
  return known.find(id => names.includes(id.toUpperCase())) ?? '';
};

/**
 * The page's clock and lanes. A review copy can be opened at another time (`?at=2027-02-06T00:00`, Vietnam time) and with lanes as
 * operations may set them (`?open=US&full=AU&late=CA`, or `closed`), to see what customers will see. The public site ignores all five.
 */
function situation(query: Query) {
  const at = isTrial() ? Date.parse(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(String(query.at)) ? `${query.at}:00+07:00` : '') : Number.NaN;
  const live = Number.isNaN(at);
  const asked = (id: string) => Object.keys(TRIED).find(state => String(query[state] ?? '').toUpperCase().split(',').includes(id));
  const lanes = isTrial()
    ? Object.fromEntries(Object.entries(LANES).map(([id, lane]) => [id, { ...lane, ...TRIED[asked(id) ?? ''] }]))
    : LANES;
  return { now: live ? Date.now() : at, live, lanes };
}

export function giftsRoute(lang: Lang) {
  return {
    generateMetadata: async ({ searchParams }: Props) => {
      if (!isPageOpen(GIFTS_PATH)) notFound();
      const { now, lanes } = situation(await searchParams);
      return pageMetadata({ lang, path: GIFTS_PATH, ...giftsMeta(lang, seasonAt(now, { lanes }).season) });
    },
    Page: async ({ searchParams }: Props) => {
      const query = await searchParams;
      if (!isPageOpen(GIFTS_PATH)) notFound();
      // What the post the visitor comes from was about: shown beside the choice, never chosen for them.
      const hint = { route: listed(query.to, ROUTES), role: listed(query.as, ROLES) };
      return (
        <SiteShell lang={lang} desk={false}>
          <GiftParcelsView lang={lang} {...situation(query)} hint={hint} trial={isTrial()} intake={isIntakeOpen('gift', process.env)} illustrated={hasMedia([GIFT_PHOTO])} />
        </SiteShell>
      );
    },
  };
}
