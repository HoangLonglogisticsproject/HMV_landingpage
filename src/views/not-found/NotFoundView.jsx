import { BrandLogo } from '@/components/common/BrandLogo';
import { BUTTON, H1, HERO_SKY, LEAD, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { CATALOGUE_PATH } from '@/i18n/routes';
import { cn } from '@/lib/utils';

const WAYS_ON = [['/ecosystem', 'Our Ecosystems'], [CATALOGUE_PATH, 'Products'], ['/contact', 'Contact']];

// 404 body: no site chrome, what happened and the ways on. One page answers every URL without a route
// (app/global-not-found.tsx), so it is in English, with a line for a Vietnamese visitor.
export function NotFoundView({ title, homeHref }) {
  return (
    <main id="main-content" className="not-found">
      <div className={cn('-mt-(--site-content-clearance) flex min-h-svh flex-col items-center justify-center gap-6 px-5 py-16 text-center', HERO_SKY)}>
        <a href={homeHref} aria-label="HMV Global home"><BrandLogo /></a>
        <h1 className={H1}>{title}</h1>
        <p className={cn(LEAD, 'max-w-[460px] text-balance')}>This address does not exist, or the page has moved.</p>
        <a href={homeHref} className={BUTTON}>Go to the homepage</a>
        <nav aria-label="Other pages" className="flex flex-wrap justify-center gap-x-6 gap-y-3">
          {WAYS_ON.map(([href, label]) => <a key={href} href={href} className={TEXT_LINK}>{label}</a>)}
        </nav>
        <p lang="vi" className={TEXT}>
          Không tìm thấy trang bạn cần. <a href={`${homeHref}vi`} hrefLang="vi" className={TEXT_LINK}>Về trang chủ tiếng Việt</a>
        </p>
      </div>
    </main>
  );
}
