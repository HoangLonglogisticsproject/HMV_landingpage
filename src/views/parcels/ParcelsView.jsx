import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Section } from '@/components/common/PageParts';
import { H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { WORLD_LAND } from '@/components/common/worldLand';
import { brandName, brandPath } from '@/data/ecosystem/architecture';
import { quotePath } from '@/data/logistics/freight';
import { parcelWords } from '@/data/logistics/parcels';
import { ParcelJourney } from '@/features/parcels/ParcelJourney';
import { GIFTS_PATH, PARCELS_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';

/** Where each way out of the page leads: gifts have a page of their own, company cargo the freight desk. */
const WAYS_OUT = { gifts: GIFTS_PATH, freight: quotePath({ need: 'unsure' }) };

// Parcels of individuals, from Vietnam and to it: the journey is the page; under it, what to know before the box is closed. `states`, `priced`,
// `trial`, `intake` and `handover`: features/parcels/ParcelJourney.jsx.
export function ParcelsView({ lang, ...journey }) {
  const c = parcelWords(lang);
  return (
    <>
      {/* The land of the route map, drawn once here so that no script carries it. */}
      <svg width="0" height="0" aria-hidden="true" className="absolute"><path id="world-land" d={WORLD_LAND} /></svg>
      <ParcelJourney lang={lang} {...journey} crumbs={<Breadcrumbs wrap lang={lang} trail={[{ name: brandName('border-trade'), path: brandPath('border-trade') }, { name: c.crumb, path: PARCELS_PATH }]} />} />
      <Section id="before" title={c.before.title}>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
          {c.before.items.map(({ title, text, link, to }) => (
            <li key={title} className="grid content-start justify-items-start gap-2 border-t-2 border-border pt-4">
              <h3 className={H3}>{title}</h3>
              <p className={TEXT}>{text}</p>
              {link && <Link to={WAYS_OUT[to]} className={TEXT_LINK}>{link}</Link>}
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
