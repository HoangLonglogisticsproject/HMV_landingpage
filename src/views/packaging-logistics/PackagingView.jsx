import { Check, Container, Layers, Maximize2, ThermometerSnowflake } from 'lucide-react';
import { Lightbox, ZoomTrigger } from '@/components/common/Lightbox';
import { CtaBand, PageHero, Section } from '@/components/common/PageParts';
import { BUTTON, BUTTON_SECONDARY, H3, TEXT, WIDTH } from '@/components/common/pageClasses';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { packagingCopy } from '@/data/logistics/operationalLogistics';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { ImagePreview } from './ImagePreview';

const FEATURE_ICONS = { temperature: ThermometerSnowflake, trucking: Container, formats: Layers };

/** A photograph of the work, itself the button that opens it full size: the icon in its corner is decorative. */
function ZoomPhoto({ image, alt, title, sizes, className }) {
  return (
    <ZoomTrigger image={image} title={title} className={cn('group relative cursor-zoom-in overflow-hidden rounded-2xl bg-sky-deep', className)}>
      <Image
        src={image}
        alt={alt}
        sizes={sizes}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
      />
      <span className="pack-zoom-btn absolute right-3 bottom-3 grid size-8 place-items-center rounded-full bg-white/90 text-navy shadow-sm" aria-hidden="true">
        <Maximize2 size={15} />
      </span>
    </ZoomTrigger>
  );
}

function Checks({ items, className }) {
  return (
    <ul className={cn('grid gap-x-8 gap-y-3', className)}>
      {items.map(text => (
        <li key={text} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-ink">
          <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  );
}

function Hero({ lang, c }) {
  const { supplyChain } = ecosystem(lang);
  return (
    <div className="pack-hero-section">
      <PageHero
        lang={lang}
        trail={[{ name: supplyChain.name, path: supplyChain.path }, { name: supplyChain.packaging.link.label, path: '/packaging-logistics' }]}
        title={c.title}
        lead={c.lead}
      />
      {/* Hairlines between the cells at every column count (four, two, one). */}
      <div className={WIDTH}>
        <ul className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border min-[600px]:grid-cols-2 min-[1024px]:grid-cols-4">
          {c.stats.map(({ value, label }) => (
            <li key={label} className="pack-stat-item flex flex-col gap-1 bg-white p-5">
              <strong className="font-display text-[17px] leading-snug font-bold text-navy">{value}</strong>
              <span className="text-sm leading-snug text-ink-muted">{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Standards({ standards, zoom }) {
  return (
    <Section id="standards" title={standards.title} text={standards.text} className="pack-standards-section">
      <ul className="grid gap-x-6 gap-y-9 min-[600px]:grid-cols-2 min-[1100px]:grid-cols-4">
        {standards.items.map(item => (
          <li key={item.id} className="pack-card flex flex-col gap-4">
            <ZoomPhoto image={item.image} alt={item.title} title={zoom} sizes="(max-width: 599px) calc(100vw - 40px), (max-width: 1099px) 46vw, 270px" className="pack-card-media aspect-[4/3]" />
            <div className="flex flex-col gap-2">
              <h3 className={H3}>{item.title}</h3>
              <p className={TEXT}>{item.text}</p>
              <span className="pack-card-badge text-sm font-medium text-ink">{item.badge}</span>
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}

// From 1024 px the photograph and the text alternate sides; below it the photograph comes first, the order of the markup.
function Stages({ stages, zoom }) {
  return (
    <Section id="loading" title={stages.title} text={stages.text} band className="pack-stages-section">
      <ol className="flex flex-col gap-10 lg:gap-14">
        {stages.items.map((stage, i) => (
          <li key={stage.id} className={cn('transport-stage-row grid items-center gap-x-14 gap-y-5 min-[1024px]:grid-cols-2', i % 2 === 1 && 'min-[1024px]:*:first:order-2')}>
            <ZoomPhoto image={stage.image} alt={stage.title} title={zoom} sizes="(max-width: 1023px) calc(100vw - 40px), 552px" className="stage-media aspect-[16/10]" />
            <div className="stage-content flex flex-col gap-3">
              <span className="stage-step-tag text-sm font-semibold text-ink-muted">{stage.stage}</span>
              <h3 className={cn(H3, 'text-[21px]')}>{stage.title}</h3>
              <p className={TEXT}>{stage.text}</p>
              <Checks items={[stage.check]} />
            </div>
          </li>
        ))}
      </ol>
      <div className="flex flex-col gap-4 border-t border-border pt-8">
        <h3 className={H3}>{stages.agreedTitle}</h3>
        <Checks items={stages.agreed} className="stage-checklist lg:grid-cols-3" />
      </div>
    </Section>
  );
}

function Protection({ protection }) {
  return (
    <Section id="protection" title={protection.title} text={protection.text} className="pack-assurance-section">
      <ul className="grid gap-x-10 gap-y-8 lg:grid-cols-3">
        {protection.items.map(({ id, title, text }) => {
          const Icon = FEATURE_ICONS[id];
          return (
            <li key={id} className="assurance-feature-box flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-sky-deep text-brand" aria-hidden="true">
                <Icon className="size-5" />
              </span>
              <div className="flex flex-col gap-2">
                <h3 className={H3}>{title}</h3>
                <p className="text-sm leading-relaxed text-ink-muted">{text}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}

// /packaging-logistics: how goods are packed, palletised and loaded, in photographs; part of the shared capability Logistics &
// Supply Chain Coordination. Server-rendered; the photo preview is the only client island.
export function PackagingView({ lang }) {
  const c = packagingCopy(lang);
  return (
    <div className="pack-logistics-page">
      <Lightbox>
        <Hero lang={lang} c={c} />
        <Standards standards={c.standards} zoom={c.zoom} />
        <Stages stages={c.stages} zoom={c.zoom} />
        <Protection protection={c.protection} />
        {/* A freight and packaging request is a logistics inquiry: the Contact page's logistics lane, not the agricultural one. */}
        <CtaBand title={c.closing.title} text={c.closing.text}>
          <Link to="/contact?service=logistics" className={BUTTON}>{c.closing.quote}</Link>
          <Link to="/supply-chain" className={BUTTON_SECONDARY}>{c.closing.supplyChain}</Link>
        </CtaBand>
        <ImagePreview lang={lang} />
      </Lightbox>
    </div>
  );
}
