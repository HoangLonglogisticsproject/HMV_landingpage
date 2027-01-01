import { MapPin } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { companyFacts } from '@/data/company/companyFacts';

// The chrome of the pages outside SiteShell: the page-scoped cassava pages (views/products/cassava/CassavaScoped) and the
// Korean market page (views/tapioca-market). The site navigation and footer link to pages in English and Vietnamese
// only, so this header links to sections of its page, to the page in its other languages when it has any (the site's
// language menu), and to one action (children).

/**
 * `nav`: { label, items: [[sectionId, label]] }; `languages`: the language menu (ScopedLanguages), or none for a page
 * in one language only.
 */
export function ScopedHeader({ nav, languages, children }) {
  return (
    <header className="site-nav scoped-nav">
      <div className="nav-inner">
        <div className="nav-left">
          <a href="/" hrefLang="en" className="wordmark" aria-label="HMV Global">
            <BrandLogo />
          </a>
        </div>
        <nav className="nav-center" aria-label={nav.label}>
          {nav.items.map(([id, label]) => (
            <a key={id} href={`#${id}`}>{label}</a>
          ))}
        </nav>
        <div className="nav-right">
          {languages}
          {/* The wrapper sizes and hides the action: the shared .nav-support-btn rules are !important. */}
          <div className="scoped-nav-desk">{children}</div>
        </div>
      </div>
    </header>
  );
}

/** The operating office address (the register's), after `addressLabel` (办公地址, 업무 사무소), and the copyright line. */
export function ScopedFooter({ addressLabel }) {
  return (
    <footer className="border-t border-sky-deep bg-sky py-10 text-sm leading-relaxed text-ink-muted">
      <div className="content-width grid gap-6">
        <p className="flex gap-2.5">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>{addressLabel}: {companyFacts.operatingOffice.address.en}</span>
        </p>
        <p suppressHydrationWarning className="border-t border-sky-deep pt-5 text-[13px]">© {new Date().getFullYear()} HMV Global</p>
      </div>
    </footer>
  );
}
