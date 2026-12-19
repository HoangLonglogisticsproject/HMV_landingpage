import { Link } from '@/lib/navigation';
import { ArrowUpRight } from 'lucide-react';
import Image from '@/lib/image';
import { insightsPillars } from '@/data/articles/insights';
import { own } from '@/lib/own';
import { EditorialCover } from './EditorialCover';

const copy = {
  en: { more: 'Read more', loading: 'Loading HMV Insights…', empty: 'No HMV Insights articles have been published yet.', error: 'HMV Insights could not be loaded. Please try again later.' },
  vi: { more: 'Đọc thêm', loading: 'Đang tải Góc nhìn HMV…', empty: 'Chưa có bài viết nào trong Góc nhìn HMV.', error: 'Không thể tải Góc nhìn HMV. Vui lòng thử lại sau.' },
};

// The card's cover: the article's picture (an editorial illustration is never zoomed, so its logo and title stay whole), its
// editorial cover graphic, or its category on a plain panel (a CMS article may have none), never an empty box.
function Cover({ p, label, eager }) {
  if (p.image) {
    return (
      <figure className={p.image.illustration ? 'insight-artwork' : undefined}>
        <Image src={p.image.src} alt={p.image.alt} width={p.image.width} height={p.image.height} sizes="(max-width: 700px) calc(100vw - 40px), (max-width: 1100px) 46vw, 368px" loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async" />
      </figure>
    );
  }
  if (p.cover) return <figure><EditorialCover cover={p.cover} label={label} /></figure>;
  return <figure className="insight-cover-text"><span aria-hidden="true">{label}</span></figure>;
}

// HMV Insights cards for a useArticleList() state, shared by the home section and /insights. `label` 'pillar' (the Insights
// page) shows each bundled article's pillar instead of its category; an article without one (CMS) keeps its category.
export function ArticleGrid({ state, lang, aboveFold = false, label = 'category' }) {
  const t = copy[lang];
  const labelOf = p => (label === 'pillar' && own(insightsPillars, p.pillar)?.label[lang]) || p.category;
  if (state.status === 'loading') {
    return (
      <div className="insight-grid" aria-busy="true">
        <output className="sr-only">{t.loading}</output>
        {[0, 1, 2].map(i => <div key={i} className="insight-card" aria-hidden="true"><figure /></div>)}
      </div>
    );
  }
  if (state.status !== 'ready') {
    const error = state.status === 'error';
    return <p className="insight-status" role={error ? 'alert' : undefined}>{error ? t.error : t.empty}</p>;
  }
  return (
    <div className="insight-grid">
      {state.items.map((p, i) => (
        <Link key={p.key} to={`/blog/${p.slug}`} className="insight-card">
          <Cover p={p} label={labelOf(p)} eager={aboveFold && i === 0} />
          <div className="insight-meta">
            <span>{labelOf(p)}</span>
            <time dateTime={p.date.iso}>{p.date.label}</time>
          </div>
          <h3>{p.title}</h3>
          <em>
            {t.more}
            <ArrowUpRight size={16} />
          </em>
        </Link>
      ))}
    </div>
  );
}
