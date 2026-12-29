import { ArrowRight } from 'lucide-react';
import { CtaBand, PageHero, Section, SectionHeading } from '@/components/common/PageParts';
import { BUTTON, FOCUS, H3, TEXT, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { brandPath } from '@/data/ecosystem/architecture';
import { products } from '@/data/hmv';
import { catalogueCopy, productCategories } from '@/data/productCategories';
import { productPhotos } from '@/data/productPhotos';
import { QuickRfqStrip } from '@/features/inquiries/QuickRfqStrip';
import { RfqButton } from '@/features/inquiries/RfqButton';
import Image from '@/lib/image';
import { CATALOGUE_PATH } from '@/i18n/routes';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { TradeMenu } from '@/features/agri-imports/TradeMenu';
import { catalogueTrail } from './trails';

const productOf = id => products.find(product => product.id === id);

/** A product group: its name and what is in it on the left, its products with their photographs beside it. */
function ProductGroup({ category, lang, copy: c, first }) {
  return (
    <section id={category.id} aria-labelledby={`${category.id}-title`}>
      <div className={cn(WIDTH, 'grid gap-x-14 gap-y-8 pb-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,9fr)] lg:pb-20')}>
        <div className="flex flex-col items-start gap-5">
          <SectionHeading id={`${category.id}-title`} title={category.name} text={category.summary} />
          <Link to={`/products/${category.id}`} className={TEXT_LINK}>
            {c.viewCategory}
            <span className="sr-only">: {category.name}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <ul className="grid gap-6 sm:auto-cols-fr sm:grid-flow-col">
          {category.products.map((id, i) => {
            const product = productOf(id);
            const photo = productPhotos[id];
            return (
              <li key={id} className="group relative flex flex-col gap-4">
                <div className="overflow-hidden rounded-2xl bg-sky">
                  <Image
                    src={photo.src}
                    alt={lang === 'vi' ? photo.altVi : photo.altEn}
                    width={photo.width}
                    height={photo.height}
                    sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 46vw, 380px"
                    loading={first && i === 0 ? 'eager' : 'lazy'}
                    decoding="async"
                    className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none sm:h-[230px] sm:aspect-auto"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className={cn(H3, 'text-[19px] group-hover:text-brand')}>
                    <Link to={`/products/${id}`} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-brand">{product[lang]}</Link>
                  </h3>
                  <p className="text-[15px] leading-snug text-ink-muted">{lang === 'vi' ? product.subVi : product.subEn}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/** What a buyer specifies for each product, in one table; stacked on a phone. */
function Specifications({ categories, lang, specifications: s }) {
  return (
    <Section id="specifications" title={s.title} text={s.text} band>
      <table className="w-full border-y border-border text-left max-md:block">
        <thead className="max-md:sr-only">
          <tr className="text-sm text-(--tone-ink)">
            <th scope="col" className="w-[30%] py-3 pr-6 font-semibold">{s.product}</th>
            <th scope="col" className="py-3 font-semibold">{s.points}</th>
          </tr>
        </thead>
        <tbody className="max-md:block">
          {categories.flatMap(category => category.products.map(id => (
            <tr key={id} className="border-t border-border max-md:flex max-md:flex-col max-md:gap-1 max-md:py-4">
              <th scope="row" className="py-4 pr-6 align-top font-semibold text-navy max-md:p-0">
                <Link to={`/products/${id}`} className={cn('rounded-sm underline-offset-4 hover:text-brand hover:underline', FOCUS)}>{productOf(id)[lang]}</Link>
              </th>
              <td className={cn(TEXT, 'py-4 align-top max-md:p-0')}>{category.specify[id]}</td>
            </tr>
          )))}
        </tbody>
      </table>
    </Section>
  );
}

// /ecosystem/agri-trade/products: the catalogue of HMV AgriTrade. Every product in its group, what to specify for each, then the Quick RFQ; other
// goods are HMV Sourcing's. The product pages keep the buying intent of each product, the group pages that of the group.
// `imports`: the markets whose import page is open: the brand's menu then leads to them.
/** @param {{ lang: 'en' | 'vi', imports?: string[] }} props */
export function CatalogView({ lang, imports = [] }) {
  const c = catalogueCopy(lang);
  const categories = productCategories(lang);
  return (
    <div data-brand="agri-trade">
      <PageHero lang={lang} trail={catalogueTrail(lang)} title={c.title} lead={c.lead}>
        <div className="flex flex-wrap items-center gap-3">
          <RfqButton lang={lang} source="catalogue_hero">{c.quote}</RfqButton>
          <TradeMenu lang={lang} imports={imports} current={CATALOGUE_PATH} className="max-sm:w-full" />
        </div>
      </PageHero>
      {categories.map((category, i) => <ProductGroup key={category.id} category={category} lang={lang} copy={c} first={i === 0} />)}
      <Specifications categories={categories} lang={lang} specifications={c.specifications} />
      <QuickRfqStrip lang={lang} source="catalogue" className="pt-12 lg:pt-16" />
      <CtaBand title={c.outside.title} text={c.outside.text}>
        <Link to={brandPath('sourcing')} className={BUTTON}>{c.outside.link}</Link>
      </CtaBand>
    </div>
  );
}
