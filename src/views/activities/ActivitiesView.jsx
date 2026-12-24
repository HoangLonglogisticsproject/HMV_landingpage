import { ArrowRight } from 'lucide-react';
import { DetailLayout } from '@/components/layout/DetailLayout';
import { Section } from '@/components/common/PageParts';
import { TEXT_LINK } from '@/components/common/pageClasses';
import { architecture } from '@/data/ecosystem/architecture';
import { copy, photoCopy, photos } from '@/data/hmv';
import { logisticsActivities } from '@/data/logistics/logisticsActivities';
import { Link } from '@/lib/navigation';
import { activitiesMeta } from '../meta';
import { PhotoGrid } from './PhotoGrid';

// The people and places behind HMV, in the photographs' own sizes; the captions describe what is shown.
const people = lang => {
  const { visit, outdoor, materialVisit, gathering } = copy[lang];
  const c = photoCopy[lang];
  return [
    { src: photos.farmTeam, label: c.farmTeam, width: 1308, height: 1600 },
    { src: photos.factory, label: visit, width: 960, height: 1280 },
    { src: photos.openingGroup, label: c.openingGroup, width: 1199, height: 1600 },
    { src: photos.farm, label: c.farm, width: 1280, height: 960 },
    { src: photos.grower, label: c.grower, width: 960, height: 1280 },
    { src: photos.opening, label: c.opening, width: 1200, height: 1600 },
    { src: photos.openingFlowers, label: c.flowers, width: 1199, height: 1600 },
    { src: photos.outdoor, label: outdoor, width: 1200, height: 1600 },
    { src: photos.forest, label: outdoor, width: 1218, height: 912 },
    { src: photos.discussion, label: materialVisit, width: 900, height: 1600 },
    { src: photos.material, label: materialVisit, width: 1200, height: 1600 },
    { src: photos.gathering, label: gathering, width: 1600, height: 1200 },
  ];
};

const COPY = {
  en: { people: 'Beyond the desk', work: 'On the ground', workText: 'Ports, container depots, factories and the planning room, as our team sees them.', close: 'Close photo' },
  vi: { people: 'Những kết nối ngoài văn phòng', work: 'Tại hiện trường', workText: 'Cảng, bãi container, nhà máy và phòng điều hành, qua góc nhìn của đội ngũ HMV.', close: 'Đóng ảnh' },
};

// Activities page body, shared by both languages. The photo grids are the client islands.
export function ActivitiesView({ lang }) {
  const { photoNote, activities } = copy[lang];
  const { supplyChain } = architecture(lang);
  const c = COPY[lang];
  return (
    <DetailLayout lang={lang} trail={[{ name: activities, path: '/activities' }]} {...activitiesMeta(lang)}>
      <Section id="people" title={c.people}>
        <PhotoGrid items={people(lang)} note={photoNote} closeLabel={c.close} eager={2} />
      </Section>
      <Section id="logistics-action" title={c.work} text={c.workText} band>
        <PhotoGrid items={logisticsActivities.map(photo => ({ ...photo, label: photo[lang] }))} note={photoNote} closeLabel={c.close} />
        <p className="text-sm text-ink-muted">{photoNote}</p>
        <Link to={supplyChain.path} className={TEXT_LINK}>
          {supplyChain.name}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Section>
    </DetailLayout>
  );
}
