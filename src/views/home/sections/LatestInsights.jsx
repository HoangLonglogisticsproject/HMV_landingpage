import { Link } from '@/lib/navigation';
import { ArrowUpRight } from 'lucide-react';
import { ArticleGrid } from '@/features/articles/ArticleGrid';
import { insightsName } from '@/data/articles/insights';

// The home section of HMV Insights. `state` is the bundled or server-fetched article list (src/next/content.ts), in its own
// order: the agricultural articles lead (data/articles/articles.js), unlike the Insights page, which orders by date.
export function LatestInsights({ lang, state }) {
  const vi = lang === 'vi';
  return (
    <section
      className="insights-home section-pad"
      aria-labelledby="insights-title"
    >
      <div className="content-width">
        <div className="section-heading">
          <div>
            <p className="eyebrow">HMV INSIGHTS</p>
            <h2 id="insights-title">{insightsName[lang]}</h2>
          </div>
          <Link className="text-link" to="/insights">
            {vi ? 'Xem tất cả bài viết' : 'All insights'}
            <ArrowUpRight size={18} />
          </Link>
        </div>
        <ArticleGrid state={state} lang={lang} />
      </div>
    </section>
  );
}
