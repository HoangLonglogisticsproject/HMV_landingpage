import { ArrowRight } from 'lucide-react';
import { CtaBand, ScopeColumns, Section } from '@/components/common/PageParts';
import { BUTTON_SECONDARY, FOCUS, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { copy, photoCopy, photos, products, stages } from '@/data/hmv';
import { catalogueCopy, productCategories } from '@/data/productCategories';
import { productPhotos } from '@/data/productPhotos';
import { QuickRfqStrip } from '@/features/inquiries/QuickRfqStrip';
import { RfqButton } from '@/features/inquiries/RfqButton';
import { StickyRfqCta } from '@/features/inquiries/StickyRfqCta';
import { PageCta } from '@/features/trade-desk/PageCta';
import { CATALOGUE_PATH } from '@/i18n/routes';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Audience, BrandHero, Problems, Reasons, ServiceJsonLd } from './BrandParts';
import { TradeMenu } from '@/features/agri-imports/TradeMenu';
import { brandCopy } from './brandCopy';

/** The catalogue in one view: each product group with its products, all leading to their pages. */
function ProductGroups({ lang }) {
  const c = catalogueCopy(lang);
  return (
    <Section id="products" title={c.title} text={c.lead}>
      <div className="grid gap-x-10 gap-y-12 lg:grid-cols-3">
        {productCategories(lang).map(category => (
          <div key={category.id} className="flex flex-col gap-4">
            <h3 className={cn(H3, 'text-[19px]')}>
              <Link to={`/products/${category.id}`} className={cn('rounded-sm hover:text-(--tone-ink)', FOCUS)}>{category.name}</Link>
            </h3>
            <ul className="flex flex-col border-t-2 border-(--tone)/60">
              {products.filter(({ id }) => category.products.includes(id)).map(product => {
                const photo = productPhotos[product.id];
                return (
                  <li key={product.id} className="border-b border-border">
                    <Link to={`/products/${product.id}`} className={cn('group flex items-center gap-4 rounded-md py-3', FOCUS)}>
                      <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="96px" quality={50} loading="lazy" className="size-[72px] shrink-0 rounded-xl object-cover" />
                      <span className="flex flex-col gap-0.5">
                        <span className="text-[16px] font-semibold text-navy group-hover:text-brand">{product[lang]}</span>
                        <span className="text-[13px] leading-snug text-ink-muted">{lang === 'vi' ? product.subVi : product.subEn}</span>
                      </span>
                      <ArrowRight className="ml-auto size-4 shrink-0 text-brand" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
      <Link to={CATALOGUE_PATH} className={TEXT_LINK}>
        {c.browse}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Section>
  );
}

/**
 * The six stages of an order (data/hmv.js `stages`), each with its anchor (the product pages link to them), beside
 * photographs of HMV's own visits.
 */
function OrderStages({ lang, title }) {
  const captions = photoCopy[lang];
  const vi = lang === 'vi';
  const pictures = [
    { src: photos.farmTeam, label: captions.farmTeam, width: 1308, height: 1600, className: 'aspect-[4/5]' },
    { src: photos.fruitWeighing, label: captions.weighing, width: 960, height: 1280, className: 'aspect-square' },
  ];
  return (
    <Section id="process" title={title} text={copy[lang].processNote} band>
      <div className="grid gap-12 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
        <ol className="flex flex-col">
          {stages.map((stage, i) => (
            <li key={stage.id} id={stage.id} className="relative flex gap-5 pb-8 last:pb-0">
              {i < stages.length - 1 && <span aria-hidden="true" className="absolute top-10 bottom-0 left-5 w-px bg-(--tone)/50" />}
              <span className="relative grid size-10 shrink-0 place-items-center rounded-full border border-(--tone) bg-white font-display text-[15px] font-bold text-(--tone-ink)">{i + 1}</span>
              <div className="flex flex-col gap-1.5 pt-1.5">
                <h3 className={H3}>{stage[lang]}</h3>
                <p className={TEXT}>{vi ? stage.viText : stage.enText}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="grid content-start gap-6 max-lg:sm:grid-cols-2">
          {pictures.map(({ src, label, width, height, className }) => (
            <figure key={src} className="flex flex-col gap-2">
              <Image src={src} alt={label} width={width} height={height} sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1023px) 46vw, 440px" loading="lazy" decoding="async" className={cn('w-full rounded-2xl object-cover', className)} />
              <figcaption className="text-[13px] text-ink-muted">{label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Section>
  );
}

// /ecosystem/agri-trade: HMV AgriTrade, the agricultural B2B supply partner. The Quick RFQ comes right after the hero (its
// buyers know what they want), then the catalogue, who buys, what HMV organises and how an order runs. The catalogue and the
// pages of its products carry the intent of each product; this page the one of the supplier. `imports`: the markets whose import
// page is open (src/next/pageOpen.ts); `usImports`: what is said of the U.S. one then (data/agriImports.js importNotice), in place of the
// sentence that nothing is taken yet.
/** @param {{ lang: 'en' | 'vi', imports?: string[], usImports?: { title: string, text: string, link: { to: string, label: string } } }} props */
export function AgriTradeView({ lang, imports = [], usImports }) {
  const { brand, labels } = brandCopy(lang, 'agri-trade');
  const c = catalogueCopy(lang);
  return (
    <div data-brand={brand.id}>
      <ServiceJsonLd brand={brand} lang={lang} />
      <BrandHero lang={lang} brand={brand}>
        <div className="flex flex-wrap gap-3">
          <RfqButton lang={lang} source="hero">{brand.cta.label}</RfqButton>
          <Link to={CATALOGUE_PATH} className={BUTTON_SECONDARY}>{c.browse}</Link>
          <TradeMenu lang={lang} imports={imports} up className="max-sm:w-full" />
        </div>
      </BrandHero>
      <QuickRfqStrip lang={lang} source="agri_trade" className="relative z-20 pt-6 lg:-mt-6 lg:pt-0" />
      <ProductGroups lang={lang} />
      <Problems problems={brand.problems} band />
      <Audience audience={brand.audience} />
      <Section id="scope" title={brand.scope.title} text={brand.scope.text} className="pt-0 lg:pt-0">
        <ScopeColumns items={brand.scope.items.map(entry => (usImports && entry.status === 'proposed' ? { ...entry, ...usImports } : entry))} labels={labels} />
      </Section>
      <OrderStages lang={lang} title={brand.process.title} />
      <Reasons why={brand.why} />
      <CtaBand title={brand.closing.title} text={brand.closing.text}>
        <RfqButton lang={lang} source="final">{brand.cta.label}</RfqButton>
        <PageCta cta={{ desk: true, label: labels.desk }} source="agri_trade_final" secondary />
      </CtaBand>
      <StickyRfqCta lang={lang}>{brand.cta.label}</StickyRfqCta>
    </div>
  );
}
