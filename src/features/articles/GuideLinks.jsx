import { ArrowUpRight } from 'lucide-react';
import { Section } from '@/components/common/PageParts';
import { FOCUS } from '@/components/common/pageClasses';
import { articles } from '@/data/articles/articles';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

/**
 * The HMV Insights guides that support a page, as its `#guides` section: by article id, in the given order. Server-rendered
 * (the article data stays out of the browser). `published`: the slugs the active content mode publishes in `lang`
 * (src/next/content.ts); a guide it does not publish is left out, never linked to a 404, and the section with it when none is
 * left. All of them when absent.
 */
export function GuideLinks({ lang, ids, published, title, text }) {
  const guides = ids.map(id => articles.find(article => article.id === id)).filter(guide => guide && (!published || published.has(guide.slug[lang])));
  if (!guides.length) return null;
  return (
    <Section id="guides" title={title} text={text}>
      <ul className="grid gap-x-10 border-b border-border md:grid-cols-2 lg:grid-cols-3">
        {guides.map(guide => (
          <li key={guide.id} className="border-t border-border">
            <Link to={`/blog/${guide.slug[lang]}`} className={cn('group flex h-full items-start justify-between gap-4 rounded-md py-5 text-[16px] leading-snug font-semibold text-navy hover:text-brand', FOCUS)}>
              {guide.title[lang]}
              <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  );
}
