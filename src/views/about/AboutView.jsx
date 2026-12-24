import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { StatusBadge } from '@/components/common/StatusBadge';
import { CARD, FOCUS, WIDTH } from '@/components/common/pageClasses';
import { DetailLayout } from '@/components/layout/DetailLayout';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { copy } from '@/data/hmv';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { CompanyStory } from './CompanyStory';

const status = {
  en: { loading: 'Loading…', error: 'This page could not be loaded. Please try again later.', 'not-found': 'This page has not been published in English yet.' },
  vi: { loading: 'Đang tải…', error: 'Không thể tải trang. Vui lòng thử lại sau.', 'not-found': 'Trang này chưa được xuất bản bằng tiếng Việt.' },
};

/** The four brands HMV Global is the parent of, each with what it does, beside the company's own introduction. */
function Brands({ lang }) {
  const { brands, labels } = ecosystem(lang);
  return (
    <ul className={cn(CARD, 'divide-y divide-border/70 overflow-hidden shadow-[0_24px_48px_-32px_rgb(0_41_123/.45)]')}>
      {brands.map(brand => (
        <li key={brand.id} data-brand={brand.id}>
          <Link to={brand.path} className={cn('flex items-center gap-4 px-5 py-4 transition-colors hover:bg-(--tone-wash) focus-visible:-outline-offset-2', FOCUS)}>
            <BrandIcon id={brand.id} className="size-11" />
            <span className="flex flex-col items-start gap-1">
              <span className="font-display text-[17px] leading-tight font-bold"><BrandName name={brand.name} /></span>
              <span className="text-sm leading-snug text-ink-muted">{brand.positioning}</span>
              {brand.status && <StatusBadge>{labels.proposed}</StatusBadge>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

// About page body, shared by the English and Vietnamese routes. `state` is the page state of src/next/content.ts: bundled copy, or the CMS page.
export function AboutView({ lang, state }) {
  const trail = [{ name: copy[lang].about, path: '/about' }];
  if (state.status !== 'ready') {
    // CMS mode only: the heading is the nav label; the page copy itself is never replaced by bundled text.
    return (
      <DetailLayout lang={lang} trail={trail} title={copy[lang].about}>
        <div className={cn(WIDTH, 'py-12')}>
          <p className="text-ink-muted" role={state.status === 'loading' ? 'status' : 'alert'}>{status[lang][state.status]}</p>
        </div>
      </DetailLayout>
    );
  }
  const { content } = state.page;
  return (
    <DetailLayout lang={lang} trail={trail} title={content.hero.title} description={content.hero.lead} aside={<Brands lang={lang} />} contactCta={false}>
      <CompanyStory content={content} />
    </DetailLayout>
  );
}
