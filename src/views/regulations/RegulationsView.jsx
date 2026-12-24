import { DetailLayout } from '@/components/layout/DetailLayout';
import { Regulations } from '@/features/regulations/Regulations';
import { regulationCopy } from '@/data/regulations';

// Regulations page body, shared by both builds.
export function RegulationsView({ lang }) {
  const { nav, title, intro } = regulationCopy[lang];
  return (
    <DetailLayout lang={lang} trail={[{ name: nav, path: '/regulations' }]} title={title} description={intro}>
      <Regulations lang={lang} />
    </DetailLayout>
  );
}
