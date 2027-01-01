import { ChevronRight } from 'lucide-react';
import { absoluteUrl } from '@/i18n/absoluteUrl';
import { jsonLd } from '@/lib/jsonLd';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { FOCUS } from './pageClasses';

const COPY = { en: { home: 'Home', label: 'Breadcrumb' }, vi: { home: 'Trang chủ', label: 'Đường dẫn trang' } };

/**
 * Where the page sits, from the home page down to it: `trail` is [{ name, path }] with English key paths, the last one the
 * page itself. The same list is the page's BreadcrumbList, so the structured data never says more than the visible trail.
 * On a phone the trail is one row that scrolls to the screen's edge (its containers have a 20 px margin there): a trail of
 * five levels would otherwise take the room of the page's call to action. `w-0 min-w-full`: as wide as its container, which
 * the row never widens. `wrap`: a short trail that shows whole, on two rows where it must.
 */
export function Breadcrumbs({ lang, trail, wrap = false, className }) {
  const items = [{ name: COPY[lang].home, path: '/' }, ...trail];
  const data = {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(({ name, path }, i) => ({ '@type': 'ListItem', position: i + 1, name, item: absoluteUrl(path, lang) })),
  };
  return (
    <nav aria-label={COPY[lang].label} className={cn(!wrap && 'max-sm:w-0 max-sm:min-w-full', className)}>
      <ol className={cn('flex items-center gap-x-1.5 gap-y-1 text-[13px] text-ink-muted', wrap ? 'flex-wrap' : 'max-sm:-mr-5 max-sm:overflow-x-auto max-sm:pr-5 max-sm:whitespace-nowrap max-sm:[scrollbar-width:none] sm:flex-wrap')}>
        {items.map(({ name, path }, i) => (
          <li key={path} className="inline-flex items-center gap-1.5">
            {i > 0 && <ChevronRight className="size-3.5 shrink-0 opacity-60" aria-hidden="true" />}
            {i < items.length - 1 ? (
              <Link to={path} className={cn('rounded-sm py-1 underline-offset-4 hover:text-brand hover:underline max-sm:focus-visible:-outline-offset-2', FOCUS)}>{name}</Link>
            ) : (
              <span aria-current="page" className="py-1 text-ink">{name}</span>
            )}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(data) }} />
    </nav>
  );
}
