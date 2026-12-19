import { DetailLayout } from '@/components/layout/DetailLayout';
import { Regulations } from '@/features/regulations/Regulations';
import { ArticleGrid } from '@/features/articles/ArticleGrid';
import { insightsPillars, newestFirst } from '@/data/articles/insights';
import { insightsMeta } from '../meta';

// ponytail: first 100 (the CMS maximum page size); add pagination UI when HMV Insights outgrows it.
export const INSIGHTS_PAGE_SIZE = 100;

// HMV Insights page body, shared by both builds. `articles` is the list state (bundled, or the CMS in CMS mode). The legend
// names the three pillars the cards are labelled with; it is text, not a filter.
export function InsightsView({ lang, articles }) {
  return (
    <DetailLayout lang={lang} {...insightsMeta(lang)}>
      {/* Not `section-pad` (90–112 px above and below: too much between the heading and the articles): the spacing is this page's. */}
      <section className="pt-10 pb-14 max-sm:pt-8 max-sm:pb-10">
        <div className="content-width">
          <dl className="mb-8 grid gap-x-8 gap-y-4 border-y border-navy/10 py-6 text-sm leading-relaxed min-[901px]:grid-cols-3">
            {Object.entries(insightsPillars).map(([id, pillar]) => (
              <div key={id}>
                <dt className="font-semibold text-navy">{pillar.label[lang]}</dt>
                <dd className="mt-1 text-ink-muted">{pillar.text[lang]}</dd>
              </div>
            ))}
          </dl>
          <ArticleGrid state={newestFirst(articles)} lang={lang} aboveFold label="pillar" />
        </div>
      </section>
      <Regulations lang={lang} limit={3} />
    </DetailLayout>
  );
}
