import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Button } from '@/components/ui/button';
import { insightsName } from '@/data/articles/insights';
import { ArticleBody } from '@/features/articles/ArticleBody';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { CATALOGUE_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { own } from '@/lib/own';
import { BackButton } from './BackButton';
import { articleCopy } from './copy';
import Image from '@/lib/image';
import { EditorialCover } from '@/features/articles/EditorialCover';

// The Contact page lanes an article's closing call to action can open, by the bundled article's `lane`: a controlled table,
// never a URL from content. `/contact` opens its default lane, HMV Global AgriTrade's.
const LANES = { logistics: '/contact?service=logistics', agriculture: '/contact' };

// The closing call to action. A guide with a lane opens that lane of the Contact page; an article with a Trade Desk source
// opens the desk with its product; others keep the quotation form.
function ArticleAction({ a, t }) {
  const lane = own(LANES, a.lane);
  if (lane) {
    return <Button asChild size="pill"><Link to={lane}>{a.ctaLabel ?? t.shipment}<ArrowUpRight size={18} /></Link></Button>;
  }
  if (a.tradeDesk) {
    return <TradeDeskButton size="pill" product={a.product} source={a.tradeDesk}>{a.ctaLabel ?? t.tradeDesk}<ArrowUpRight size={18} /></TradeDeskButton>;
  }
  return <Button asChild size="pill"><Link to={`${CATALOGUE_PATH}#initiate-trade`}>{t.quote}<ArrowUpRight size={18} /></Link></Button>;
}

// The picture above the article. A photograph fills the wide frame; an editorial illustration (the owner's artwork, with
// the HMV logo and a title in the picture) is shown whole at 4:3 with a caption saying it is not documentary evidence; an
// article without a picture may have an editorial cover graphic in the same 4:3 frame.
function ArticleHero({ a, t }) {
  const sizes = '(max-width: 1120px) calc(100vw - 40px), 1080px';
  if (a.image?.illustration) {
    return (
      <figure className="article-hero article-hero--artwork">
        <Image src={a.image.src} alt={a.image.alt} width={a.image.width} height={a.image.height} sizes="(max-width: 760px) calc(100vw - 40px), 720px" loading="eager" fetchPriority="high" decoding="async" />
        <figcaption>{t.illustration}</figcaption>
      </figure>
    );
  }
  if (a.image) {
    return <figure className="article-hero"><Image src={a.image.src} alt={a.image.alt} width={a.image.width} height={a.image.height} sizes={sizes} loading="eager" fetchPriority="high" decoding="async" style={a.image.position ? { objectPosition: a.image.position } : undefined} /></figure>;
  }
  if (a.cover) return <figure className="article-hero article-hero--artwork"><div className="article-cover"><EditorialCover cover={a.cover} label={a.category} /></div></figure>;
  return null;
}

// Article page content inside the site shell, shared by both builds. `state` is an article resolution
// (loading | ready | not-found | unavailable | error); `readIn` is the adapter's action to the other language.
/** @param {{ lang: 'en' | 'vi', state: { status: string, article?: object, locale?: string }, readIn?: import('react').ReactNode }} props */
export function ArticleView({ lang, state, readIn }) {
  const a = state.article;
  const t = articleCopy[lang];
  const message = t.status[state.status];
  let heading = <p className="article-note"><output>{t.loading}</output></p>;
  if (a) {
    heading = (
      <>
        <Breadcrumbs lang={lang} trail={[{ name: insightsName[lang], path: '/insights' }, { name: a.title, path: `/blog/${a.alternates[lang]}` }]} className="mb-5" />
        <p className="article-meta"><span>{a.category}</span><time dateTime={a.date.iso}>{a.date.label}</time></p>
        <h1>{a.title}</h1>
      </>
    );
  } else if (message) {
    heading = (
      <>
        <h1>{message[0]}</h1>
        <p className="article-note">{message[1]}</p>
        <div className="article-status-actions">
          {readIn}
          <Button asChild variant="outline"><Link to="/insights">{t.all}</Link></Button>
        </div>
      </>
    );
  }
  return (
    <>
      <div className="article-col">
        <BackButton><ArrowLeft size={16} />{t.back}</BackButton>
        {heading}
      </div>
      {a && (
        <>
          <ArticleHero a={a} t={t} />
          <article className="article-col article-body article-body--insights">
            <ArticleBody doc={a.content} lang={lang} />
            <aside className="article-cta glass">
              {/* Bundled articles about a product link their question to its page; CMS articles have no product. */}
              {a.cta && <p>{a.product ? <Link to={`/products/${a.product}`}>{a.cta}</Link> : a.cta}</p>}
              <ArticleAction a={a} t={t} />
            </aside>
          </article>
        </>
      )}
    </>
  );
}
