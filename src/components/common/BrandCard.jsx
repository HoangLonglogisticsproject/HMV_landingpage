import { ArrowRight } from 'lucide-react';
import { brandMedia } from '@/data/ecosystem/brandMedia';
import Image from '@/lib/image';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { BrandIcon, BrandName } from './BrandMark';
import { StatusBadge } from './StatusBadge';
import { PhotoWave } from './PhotoWave';
import { H3 } from './pageClasses';

/**
 * One of the four business brands: its photograph, name, positioning and one line on what it does, then its status while it is
 * in development, or its tagline where it has a confirmed one. The whole card leads to its landing page.
 */
export function BrandCard({ brand, lang, proposed }) {
  const photo = brandMedia[brand.id];
  return (
    <li data-brand={brand.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/60 bg-white shadow-[0_18px_40px_-28px_rgb(0_41_123/.35)] transition-shadow hover:shadow-[0_24px_48px_-24px_rgb(0_41_123/.45)]">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={photo.src}
          alt={photo.alt(lang)}
          width={photo.width}
          height={photo.height}
          sizes="(max-width: 639px) calc(100vw - 40px), (max-width: 1099px) 46vw, 290px"
          loading="lazy"
          className="size-full object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
          style={{ objectPosition: photo.position }}
        />
        <PhotoWave />
      </div>
      <div className="flex grow flex-col gap-3 px-5 pt-1 pb-5">
        <div className="flex items-center gap-3">
          <BrandIcon id={brand.id} />
          <h3 className={cn(H3, 'text-[19px] leading-[1.2]')}>
            <Link to={brand.path} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-brand">
              <BrandName name={brand.name} />
            </Link>
          </h3>
        </div>
        <p className="text-[15px] leading-snug font-medium text-ink">{brand.positioning}</p>
        <p className="text-sm leading-relaxed text-ink-muted">{brand.summary}</p>
        <div className="mt-auto flex items-end gap-3 pt-2">
          {brand.status && <StatusBadge>{proposed}</StatusBadge>}
          {brand.tagline && <span className="text-[13px] leading-snug font-semibold text-(--tone-ink)">{brand.tagline}</span>}
          <span aria-hidden="true" className="ml-auto grid size-9 shrink-0 place-items-center rounded-full border border-brand/40 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
            <ArrowRight className="size-4" />
          </span>
        </div>
      </div>
    </li>
  );
}
