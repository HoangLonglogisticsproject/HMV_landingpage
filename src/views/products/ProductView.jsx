import { ArrowRight, Check } from 'lucide-react';
import { CtaBand, PointColumns, Section } from '@/components/common/PageParts';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { H1, H3, HERO_SKY, LEAD, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { copy, photoCopy, stages } from '@/data/hmv';
import { PRODUCT_ID as PASSION_FRUIT, passionFruitPages, segmentPath } from '@/data/passion-fruit/passionFruitPages';
import { catalogueCopy, categoryOf, productCategories } from '@/data/productCategories';
import { productPages } from '@/data/productPages';
import { productPhotos } from '@/data/productPhotos';
import { QuickRfq } from '@/features/inquiries/QuickRfq';
import { RfqButton } from '@/features/inquiries/RfqButton';
import { PageCta } from '@/features/trade-desk/PageCta';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { productMeta } from '../meta';
import { ProductJsonLd, TrailBar } from './ProductParts';
import { productTrail } from './trails';
import { CassavaProcurementContent } from './cassava/CassavaProcurement';
import { PassionFruitView } from './passion-fruit/PassionFruitView';

// The cassava page's links to articles (its guide cards and the market module), only to those the content mode publishes:
// a guide card or link without a destination is left out, and the guides section with it when none is left.
function withPublishedArticles(content, published) {
  if (!published) return content;
  const live = href => published.has(href.split('/').pop());
  const items = content.guides?.items.filter(guide => live(guide.href));
  return {
    ...content,
    guides: items?.length ? { ...content.guides, items } : undefined,
    market: content.market && { ...content.market, link: live(content.market.link.href) ? content.market.link : undefined },
  };
}

const TEXTS = {
  en: { rfq: 'Request a quotation', points: 'What to specify', documents: 'Documents and market access', route: 'How an order is organised', licence: 'License', final: 'Not sure what to specify?', finalText: 'HMV Trade Desk asks for the essential details of your request, one at a time.', desk: 'Ask HMV Trade Desk' },
  vi: { rfq: 'Yêu cầu báo giá', points: 'Cần nêu quy cách gì', documents: 'Chứng từ và điều kiện vào thị trường', route: 'Một đơn hàng được tổ chức thế nào', licence: 'Giấy phép', final: 'Chưa rõ cần nêu những gì?', finalText: 'HMV Trade Desk lần lượt hỏi các thông tin cần thiết cho yêu cầu của bạn.', desk: 'Trao đổi với HMV Trade Desk' },
};

/** The product's photograph with its source: a reference photograph says it is one, and names its author and licence. */
function ProductPhoto({ photo, lang }) {
  const vi = lang === 'vi';
  return (
    <figure className="flex flex-col gap-2.5">
      <Image
        src={photo.src}
        width={photo.width}
        height={photo.height}
        sizes="(max-width: 1023px) calc(100vw - 40px), 540px"
        loading="eager"
        fetchPriority="high"
        decoding="async"
        alt={vi ? photo.altVi : photo.altEn}
        className="aspect-[4/3] w-full rounded-2xl object-cover"
      />
      <figcaption className="text-[13px] leading-relaxed text-ink-muted">
        {vi ? photo.sourceVi : photo.sourceEn}
        {photo.sourceUrl && <>{' '}<a href={photo.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand">{photo.credit}</a></>}
        {photo.licenseUrl && <>{' '}<a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-brand">{TEXTS[lang].licence}</a></>}
      </figcaption>
    </figure>
  );
}

/**
 * The page of a product without a dedicated one: the photograph, the points a buyer specifies, the documents of its group,
 * how an order runs (the stages are on the HMV Global AgriTrade page), then the Quick RFQ fixed to the product.
 */
function GenericProduct({ lang, product }) {
  const t = TEXTS[lang];
  const c = copy[lang];
  const category = productCategories(lang).find(({ id }) => id === categoryOf(product.id));
  return (
    <>
      <section aria-labelledby="page-title" className={cn('-mt-(--site-content-clearance)', HERO_SKY)}>
        <div className={cn(WIDTH, 'pt-7 pb-12 lg:pt-8 lg:pb-16')}>
          <Breadcrumbs lang={lang} trail={productTrail(lang, product)} className="mb-7 lg:mb-10" />
          <div className="grid items-center gap-x-14 gap-y-9 lg:grid-cols-2">
            <div className="flex flex-col items-start gap-5">
              <h1 id="page-title" className={H1}>{product[lang]}</h1>
              <p className="font-display text-[17px] font-semibold text-(--tone-ink)">{lang === 'vi' ? product.subVi : product.subEn}</p>
              <p className={LEAD}>{category.leads[product.id]}</p>
              <RfqButton lang={lang} source="product_hero">{t.rfq}</RfqButton>
              {product.seeAlso && <Link to={`/products/${product.seeAlso.id}`} className={cn(TEXT_LINK, 'inline')}>{product.seeAlso[lang]}</Link>}
            </div>
            <ProductPhoto photo={productPhotos[product.id]} lang={lang} />
          </div>
        </div>
      </section>

      <section id="specifications" aria-labelledby="specifications-title">
        <div className={cn(WIDTH, 'grid gap-x-14 gap-y-8 py-12 lg:grid-cols-2 lg:py-16')}>
          <div className="flex flex-col gap-4">
            <h2 id="specifications-title" className={cn(H3, 'text-[24px] sm:text-[28px]')}>{t.points}</h2>
            <p className={cn(TEXT, 'text-[16px]')}>{category.specify[product.id]}</p>
            <p className="text-sm leading-relaxed text-ink-muted">{c.specNote} {photoCopy[lang].organic}</p>
          </div>
          <ul className="flex flex-col divide-y divide-border border-y border-border">
            {product.specs.map(spec => (
              <li key={spec} className="flex items-center gap-3 py-4 text-[16px] font-medium text-ink">
                <Check className="size-[18px] shrink-0 text-(--tone-ink)" aria-hidden="true" />
                {spec.split(' / ')[lang === 'vi' ? 1 : 0]}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <Section id="documents" title={t.documents} band>
        <PointColumns items={category.documents} className="lg:grid-cols-4" />
        <Link to={`/products/${category.id}`} className={TEXT_LINK}>
          {catalogueCopy(lang).viewCategory}: {category.name}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </Section>

      <Section id="request" title={t.rfq} text={c.confirmed}>
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
          <QuickRfq lang={lang} product={product.id} source="product_page" guidance="started" />
          <div className="flex flex-col gap-3">
            <h3 className={H3}>{t.route}</h3>
            <ol className="flex flex-col divide-y divide-border border-y border-border">
              {stages.map((stage, i) => (
                <li key={stage.id}>
                  <Link to={`/ecosystem/agri-trade#${stage.id}`} className="group flex items-center gap-4 py-3.5 text-[15px] font-medium text-ink hover:text-brand">
                    <span className="w-4 text-sm font-semibold text-(--tone-ink)">{i + 1}</span>
                    {stage[lang]}
                    <ArrowRight className="ml-auto size-4 text-brand" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </Section>

      <CtaBand title={t.final} text={t.finalText}>
        <PageCta cta={{ desk: true, label: t.desk }} source="product_final" />
      </CtaBand>
    </>
  );
}

/** The product's own body: golden passion fruit its page per buyer segment, dried cassava chips the procurement page. */
function ProductBody({ lang, product, segment, published }) {
  if (product.id === PASSION_FRUIT) return <PassionFruitView lang={lang} segment={segment} />;
  const page = productPages[product.id];
  if (page?.procurement) {
    const content = withPublishedArticles(page[lang], published);
    return <CassavaProcurementContent content={content} lang={lang} source={lang} market={content.market} />;
  }
  return <GenericProduct lang={lang} product={product} />;
}

/**
 * Product page body, shared by the English and Vietnamese routes, inside the site's chrome (SiteShell): the product in the HMV
 * AgriTrade catalogue. A product with a page of its own design (golden passion fruit, dried cassava chips) gets the
 * breadcrumb bar above it; the others the generic page.
 * @param {{ lang: 'en' | 'vi', product: any, segment?: string, published?: Set<string> }} props `segment`: golden passion
 * fruit's buyer segment (export, the product's own URL, foodservice or retail). `published`: the article slugs the active
 * content mode publishes in `lang` (src/next/content.ts); the cassava page links only to those, all when absent.
 */
export function ProductView({ lang, product, segment, published }) {
  const dedicated = product.id === PASSION_FRUIT || Boolean(productPages[product.id]?.procurement);
  const page = segment && { name: passionFruitPages[lang].nav.items[segment], path: segmentPath(segment) };
  return (
    <div data-brand="agri-trade">
      <ProductJsonLd lang={lang} product={product} description={productMeta(lang, product, segment).description} path={page?.path} />
      {dedicated && <TrailBar lang={lang} trail={productTrail(lang, product, page)} />}
      <ProductBody lang={lang} product={product} segment={segment} published={published} />
    </div>
  );
}
