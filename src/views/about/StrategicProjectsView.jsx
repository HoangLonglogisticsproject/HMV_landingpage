import { ArrowRight } from 'lucide-react';
import { CtaBand, PageHero, Section } from '@/components/common/PageParts';
import { BUTTON } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import { copy, photos } from '@/data/hmv';
import { Link } from '@/lib/navigation';
import Image from '@/lib/image';

// /about/strategic-projects: renewable-energy projects, kept apart from HMV's four brands and never presented as a
// service in operation. The scope is the company profile's ("advice and investor connections for wind and solar energy
// projects"); no project, capacity, supply or commitment is stated. No intake: none takes these requests.
const t = (en, vi) => ({ en, vi });
const COPY = {
  crumb: t('Strategic projects', 'Dự án chiến lược'),
  title: t('Strategic projects: wind and solar energy', 'Dự án chiến lược: điện gió và điện mặt trời'),
  lead: t(
    'Beyond its four brands, HMV Global follows renewable-energy projects in Vietnam: advice on project opportunities and connections between investors and project developers.',
    'Ngoài bốn thương hiệu, HMV Global theo dõi các dự án năng lượng tái tạo tại Việt Nam: tư vấn cơ hội dự án và kết nối nhà đầu tư với chủ đầu tư dự án.',
  ),
  status: t('Exploratory', 'Đang tìm hiểu'),
  scopeTitle: t('What this covers', 'Phạm vi'),
  scope: [
    t('Advice on wind and solar energy project opportunities', 'Tư vấn cơ hội dự án điện gió và điện mặt trời'),
    t('Connections between investors and project developers', 'Kết nối nhà đầu tư với chủ đầu tư dự án'),
  ],
  note: t(
    'This activity is exploratory and project-based. It is not a service of any HMV brand: no project, capacity or supply is stated here, and any engagement is agreed project by project.',
    'Hoạt động này đang ở giai đoạn tìm hiểu và thực hiện theo từng dự án. Đây không phải dịch vụ của thương hiệu HMV nào: trang này không nêu dự án, công suất hay nguồn cung nào, và mọi hợp tác được thống nhất theo từng dự án.',
  ),
  alt: t('Wind turbines in Vietnam (illustration)', 'Tuabin điện gió tại Việt Nam (ảnh minh họa)'),
  ctaTitle: t('What HMV Global does today', 'HMV Global đang làm gì'),
  ctaText: t(
    'Agricultural trade, Vietnam–Cambodia border operations and global sourcing, with a B2B cargo and fulfillment network in development.',
    'Thương mại nông sản, vận hành biên giới Việt Nam – Campuchia và tìm nguồn hàng toàn cầu, cùng một mạng lưới cargo và fulfillment B2B đang phát triển.',
  ),
  cta: t('Explore our ecosystem', 'Khám phá hệ sinh thái'),
};
const strategicProjectsCopy = lang => Object.fromEntries(Object.entries(COPY).map(([k, v]) => [k, Array.isArray(v) ? v.map(x => x[lang]) : v[lang]]));

export function StrategicProjectsView({ lang }) {
  const c = strategicProjectsCopy(lang);
  return (
    <>
      <PageHero
        lang={lang}
        trail={[{ name: copy[lang].about, path: '/about' }, { name: c.crumb, path: '/about/strategic-projects' }]}
        title={c.title}
        lead={c.lead}
        aside={
          <Image src={photos.wind} alt={c.alt} width={1024} height={1024} sizes="(max-width: 1023px) calc(100vw - 40px), 460px" loading="eager" decoding="async" className="aspect-[4/3] w-full rounded-2xl object-cover" />
        }
      >
        <StatusBadge>{c.status}</StatusBadge>
      </PageHero>
      <Section id="scope" title={c.scopeTitle} text={c.note}>
        <ul className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
          {c.scope.map(text => <li key={text} className="border-t-2 border-brand/60 pt-4 font-display text-[17px] leading-snug font-bold text-navy">{text}</li>)}
        </ul>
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
