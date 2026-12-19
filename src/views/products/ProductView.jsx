import { ArrowUpRight, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DetailLayout } from '@/components/layout/DetailLayout';
import { Link } from '@/lib/navigation';
import { copy, stages, photoCopy } from '@/data/hmv';
import { productPhotos } from '@/data/productPhotos';
import { productPages } from '@/data/productPages';
import { productMeta } from '../meta';
import { CassavaProcurementContent } from './cassava/CassavaProcurement';
import { PRODUCT_ID } from '@/data/passion-fruit/passionFruitPages';
import { PassionFruitView } from './passion-fruit/PassionFruitView';
import Image from '@/lib/image';

// Product page body, shared by the English and Vietnamese routes, inside the site's chrome (SiteShell). `product` is
// undefined only for an unknown id, which the routes answer with a 404. Golden passion fruit gets its buyer-segment pages (`segment`: export, the product's own URL,
// foodservice or retail); dried cassava chips the cassava procurement page (`procurement`, data/productPages.js, as on the
// Chinese and Korean pages); the remaining products the generic one.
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

/**
 * @param {{ lang: string, product?: any, segment?: string, published?: Set<string> }} props `published`: the article slugs the
 * active content mode publishes in `lang` (src/next/content.ts); the cassava page links only to those, all when absent.
 */
export function ProductView({ lang, product, segment, published }) {
  if (product?.id === PRODUCT_ID) return <PassionFruitView lang={lang} segment={segment} />;
  const page = product && productPages[product.id];
  if (page?.procurement) {
    const content = withPublishedArticles(page[lang], published);
    return <CassavaProcurementContent content={content} lang={lang} source={lang} market={content.market} />;
  }
  const t = copy[lang];
  const photo = product && productPhotos[product.id];
  return (
    <DetailLayout lang={lang} {...productMeta(lang, product)} title={product ? product[lang] : t.notfound}>
      {product && (
        <section className="section-pad">
          <div className="content-width product-detail">
            <div>
              {photo && (
                <figure className="product-detail-photo">
                  <Image
                    src={photo.src}
                    width={photo.width}
                    height={photo.height}
                    sizes="(max-width: 600px) calc(100vw - 40px), (max-width: 1280px) 45vw, 530px"
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    alt={lang === 'vi' ? photo.altVi : photo.altEn}
                  />
                  <figcaption>
                    {lang === 'vi' ? photo.sourceVi : photo.sourceEn}
                    {photo.sourceUrl && (
                      <>
                        {' '}
                        ·{' '}
                        <a
                          href={photo.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {photo.credit}
                        </a>
                        {photo.licenseUrl && (
                          <>
                            {' '}
                            ·{' '}
                            <a
                              href={photo.licenseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {lang === 'vi' ? 'Giấy phép' : 'License'}
                            </a>
                          </>
                        )}
                      </>
                    )}
                  </figcaption>
                </figure>
              )}
              <p className="eyebrow">
                {t.productsLabel} / {product.category}
              </p>
              <h2>{t.specTitle}</h2>
              <p className="body-copy">{t.productsText}</p>
              {product.seeAlso && (
                <p className="money-see-also">
                  <Link to={`/products/${product.seeAlso.id}`}>{product.seeAlso[lang]}</Link>
                </p>
              )}
              <ul>
                {product.specs.map(s => (
                  <li key={s}>
                    <Check size={18} />
                    {s.split(' / ')[lang === 'vi' ? 1 : 0]}
                  </li>
                ))}
              </ul>
              <p className="commercial-note">{t.specNote}</p>
              <p className="commercial-note">{photoCopy[lang].organic}</p>
              <Button asChild size="lg" variant="brand">
                <Link to={`/contact?product=${encodeURIComponent(product.id)}`}>
                  {t.ask}
                  <ArrowUpRight />
                </Link>
              </Button>
            </div>
            <div className="product-route">
              <p className="eyebrow">{t.chainLabel}</p>
              {stages.map((s, i) => (
                <Link key={s.id} to={`/supply-chain#${s.id}`}>
                  <span>0{i + 1}</span>
                  {s[lang]}
                  <ArrowUpRight size={16} />
                </Link>
              ))}
              <p className="commercial-note">{t.confirmed}</p>
            </div>
          </div>
        </section>
      )}
    </DetailLayout>
  );
}
