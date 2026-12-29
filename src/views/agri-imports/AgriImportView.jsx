import { ArrowDown, ChevronDown, MapPin } from 'lucide-react';
import { BrandIcon, BrandName } from '@/components/common/BrandMark';
import { Breadcrumbs } from '@/components/common/Breadcrumbs';
import { Lightbox, ZoomTrigger } from '@/components/common/Lightbox';
import { CtaBand, PointColumns, Section } from '@/components/common/PageParts';
import { PhotoHero } from '@/components/common/PhotoHero';
import { BUTTON, FOCUS, H1, H3, LEAD, TEXT, WIDTH } from '@/components/common/pageClasses';
import { importPhotos } from '@/data/agriImportPhotos';
import { importCopy, importPath } from '@/data/agriImports';
import { brandPath } from '@/data/ecosystem/architecture';
import { ImportButton } from '@/features/agri-imports/ImportButton';
import { ImportDesk } from '@/features/agri-imports/ImportDesk';
import { ImportProducts } from '@/features/agri-imports/ImportProducts';
import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import { PhotoPreview } from './PhotoPreview';

/** Every application with what is agreed for it, in the page itself: read, found by search engines and printed without a click. */
function Specifications({ c }) {
  return (
    <Section id="specifications" title={c.specs.title} text={c.specs.text} band>
      <div className="grid gap-x-14 gap-y-10 lg:grid-cols-2">
        {c.items.flatMap(item => item.uses.map(use => (
          <div key={use.id} data-use={use.id} className="flex flex-col gap-3">
            <h3 className={H3}>{use.name}</h3>
            <p className="text-sm font-medium text-(--tone-ink)">{use.app}</p>
            <dl className="border-b border-border">
              {use.spec.map(({ title, text }) => (
                <div key={title} className="grid gap-x-6 gap-y-0.5 border-t border-border py-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                  <dt className="text-[15px] font-semibold text-navy">{title}</dt>
                  <dd className="text-[15px] leading-relaxed text-ink-muted">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        )))}
      </div>
    </Section>
  );
}

function Fields({ c, lang }) {
  return (
    <Section id="fields" title={c.fields.title} text={c.market.fieldsText}>
      <ul className="grid gap-6 sm:grid-cols-3">
        {c.market.fields.map(id => {
          const photo = importPhotos[id];
          return (
            <li key={id}>
              <ZoomTrigger image={id} title={c.enlarge} className={cn('group rounded-2xl', FOCUS)}>
                <Image src={photo.src} alt="" width={photo.width} height={photo.height} sizes="(max-width: 639px) calc(100vw - 40px), 370px" loading="lazy" decoding="async" className="aspect-[4/3] w-full rounded-2xl object-cover" />
                <span className="mt-2.5 block text-[15px] font-semibold text-navy group-hover:text-brand">{photo.alt[lang]}</span>
              </ZoomTrigger>
              <p className="text-[13px] text-ink-muted">{photo.author} · {photo.licence}</p>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

const DISCLOSURE = 'group border-b border-border';
const SUMMARY = cn('flex min-h-13 cursor-pointer list-none items-center justify-between gap-4 py-3 text-[16px] font-semibold text-navy [&::-webkit-details-marker]:hidden', FOCUS);
const Disclosure = ({ title, children }) => (
  <details className={DISCLOSURE}>
    <summary className={SUMMARY}>
      {title}
      <ChevronDown className="size-4 shrink-0 text-brand transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
    </summary>
    <div className={cn(TEXT, 'max-w-[760px] pb-5')}>{children}</div>
  </details>
);

function Credits({ c, lang }) {
  const ids = [c.market.hero, ...c.items.map(item => item.photo), ...c.market.fields];
  const link = 'underline underline-offset-4 hover:text-brand';
  return (
    <Disclosure title={c.credits}>
      <p>{c.creditsNote}</p>
      <ul className="mt-3 grid gap-1.5">
        {ids.map(id => {
          const { alt, author, source, licence, terms } = importPhotos[id];
          return (
            <li key={id}>
              <a href={source} target="_blank" rel="noopener noreferrer" className={cn(link, FOCUS)}>{alt[lang]}</a> · {author} · <a href={terms} target="_blank" rel="noopener noreferrer" className={cn(link, FOCUS)}>{licence}</a>
            </li>
          );
        })}
      </ul>
    </Disclosure>
  );
}

// /ecosystem/agri-trade/imports/<market>: what HMV AgriTrade prepares to import, for processors in Vietnam and for suppliers of that
// market. Products first, readable without giving any detail; the exports stay in the catalogue. No Trade Desk: a product
// outside the catalogue would be taken as a sourcing request there. `menu`: the brand's trade menu; `trial`: a review copy;
// `photos`: whether this build has the photographs (next/media.ts).
export function AgriImportView({ lang, id, menu, trial, intake, photos }) {
  const c = importCopy(lang, id);
  const hero = importPhotos[c.market.hero];
  return (
    <div data-brand="agri-trade">
      <Lightbox>
        <ImportDesk lang={lang} market={id} trial={trial} intake={intake} photos={photos}>
          <PhotoHero
            photo={photos ? hero : null}
            alt={hero.alt[lang]}
            wave
            overlay={(
              <ZoomTrigger image={c.market.hero} title={c.enlarge} className={cn('absolute top-3 right-4 z-10 inline-flex! min-h-11 w-auto! items-center gap-1.5 rounded-full bg-[rgb(0_18_51/.72)] px-3.5 text-[13px] font-medium text-white lg:top-auto lg:right-8 lg:bottom-[17%]', FOCUS)}>
                <MapPin className="size-4" aria-hidden="true" />
                {hero.place[lang]}
              </ZoomTrigger>
            )}
          >
            <Breadcrumbs lang={lang} trail={[{ name: 'HMV AgriTrade', path: brandPath('agri-trade') }, { name: c.market.crumb, path: importPath(id) }]} />
            {menu}
            {trial && <p className="rounded-lg bg-amber-50 px-3 py-1.5 text-[13px] font-semibold text-amber-800 ring-1 ring-amber-300">{c.preview}</p>}
            <p className="flex items-center gap-3 font-display text-[19px] font-bold"><BrandIcon id="agri-trade" className="size-10" /><span><BrandName name="HMV AgriTrade" /></span></p>
            <h1 id="page-title" className={H1}>{c.market.h1}</h1>
            <p className={cn(LEAD, 'max-w-[540px] text-ink')}>{c.market.lead}</p>
            <div className="flex flex-wrap gap-3">
              <a href="#products" className={BUTTON}>
                {c.explore}
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
              <ImportButton role="supplier" variant="outline">{c.market.supply}</ImportButton>
            </div>
          </PhotoHero>
          <Section id="products" title={c.products.title}>
            <ImportProducts lang={lang} />
          </Section>
          <Section id="gmo" title={c.gmo.title} text={c.gmo.text} className="pt-0 lg:pt-0">
            <PointColumns items={c.gmo.items} className="lg:grid-cols-3" />
          </Section>
          <Specifications c={c} />
          {photos && <Fields c={c} lang={lang} />}
          <Section id="faq" title={c.faq.title} className="pt-0 lg:pt-0">
            <div className="max-w-[860px] border-t border-border">
              {[...c.faq.items, intake ? c.market.taking : c.market.open].map(({ title, text }) => <Disclosure key={title} title={title}>{text}</Disclosure>)}
            </div>
          </Section>
          <CtaBand id="partners" title={c.closing.title} text={c.closing.text}>
            <ImportButton role="buyer">{c.market.partner.buyer}</ImportButton>
            <ImportButton role="supplier" variant="outline">{c.market.partner.supplier}</ImportButton>
          </CtaBand>
          {photos && <div className={cn(WIDTH, 'pb-12')}><Credits c={c} lang={lang} /></div>}
        </ImportDesk>
        <PhotoPreview lang={lang} closeLabel={c.close} />
      </Lightbox>
    </div>
  );
}
