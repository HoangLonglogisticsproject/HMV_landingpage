import { ArrowRight } from 'lucide-react';
import { CtaBand, PageHero, Section, StatusBadge } from '@/components/common/PageParts';
import { BUTTON, CARD } from '@/components/common/pageClasses';
import { photos } from '@/data/hmv';
import { Link } from '@/lib/navigation';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';

// /about/strategic-projects: renewable-energy projects, kept apart from HMV's business lines and never presented as a
// service in operation. The scope is the company profile's ("advice and investor connections for wind and solar energy
// projects"); no project, capacity, supply or commitment is stated. No intake: none takes these requests.
const t = (en, vi) => ({ en, vi });
const COPY = {
  eyebrow: t('HMV GLOBAL · STRATEGIC PROJECTS', 'HMV GLOBAL · DỰ ÁN CHIẾN LƯỢC'),
  title: t('Strategic projects: wind and solar energy', 'Dự án chiến lược: điện gió và điện mặt trời'),
  lead: t(
    'Beyond its business lines, HMV Global follows renewable-energy projects in Vietnam: advice on project opportunities and connections between investors and project developers.',
    'Ngoài các mảng kinh doanh, HMV Global theo dõi các dự án năng lượng tái tạo tại Việt Nam: tư vấn cơ hội dự án và kết nối nhà đầu tư với chủ đầu tư dự án.',
  ),
  status: t('Exploratory', 'Đang tìm hiểu'),
  scopeTitle: t('What this covers', 'Phạm vi'),
  scope: [
    t('Advice on wind and solar energy project opportunities', 'Tư vấn cơ hội dự án điện gió và điện mặt trời'),
    t('Connections between investors and project developers', 'Kết nối nhà đầu tư với chủ đầu tư dự án'),
  ],
  note: t(
    'This activity is exploratory and project-based. It is not one of HMV Global’s business lines: no project, capacity or supply is stated here, and any engagement is agreed project by project.',
    'Hoạt động này đang ở giai đoạn tìm hiểu và thực hiện theo từng dự án. Đây không phải một mảng kinh doanh của HMV Global: trang này không nêu dự án, công suất hay nguồn cung nào, và mọi hợp tác được thống nhất theo từng dự án.',
  ),
  alt: t('Wind turbines in Vietnam (illustration)', 'Tuabin điện gió tại Việt Nam (ảnh minh họa)'),
  ctaTitle: t('HMV Global’s business lines', 'Các mảng kinh doanh của HMV Global'),
  ctaText: t(
    'Agricultural trade, sourcing and international trade, and logistics services, connected by one integrated supply chain.',
    'Thương mại nông sản, tìm nguồn và thương mại quốc tế, dịch vụ logistics, kết nối bằng một chuỗi cung ứng tích hợp.',
  ),
  cta: t('See the business lines', 'Xem các mảng kinh doanh'),
};
const strategicProjectsCopy = lang => Object.fromEntries(Object.entries(COPY).map(([k, v]) => [k, Array.isArray(v) ? v.map(x => x[lang]) : v[lang]]));

export function StrategicProjectsView({ lang }) {
  const c = strategicProjectsCopy(lang);
  return (
    <>
      <PageHero eyebrow={c.eyebrow} title={c.title} lead={c.lead}>
        <StatusBadge>{c.status}</StatusBadge>
      </PageHero>
      <Section id="scope" title={c.scopeTitle} text={c.note}>
        <div className="grid items-start gap-6 lg:grid-cols-2">
          <ul className="flex flex-col gap-3">
            {c.scope.map(text => (
              <li key={text} className={cn(CARD, 'p-4 text-[15px] font-semibold text-navy')}>{text}</li>
            ))}
          </ul>
          <figure className={cn(CARD, 'w-full max-w-[480px] overflow-hidden')}>
            <Image src={photos.wind} alt={c.alt} width={1200} height={800} sizes="(max-width: 512px) calc(100vw - 32px), 480px" loading="lazy" decoding="async" className="h-auto w-full" />
          </figure>
        </div>
      </Section>
      <CtaBand title={c.ctaTitle} text={c.ctaText}>
        <Link to="/ecosystem" className={BUTTON}>
          {c.cta}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CtaBand>
    </>
  );
}
