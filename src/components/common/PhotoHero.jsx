import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import { PhotoWave } from './PhotoWave';
import { HERO_SKY, WIDTH } from './pageClasses';
import styles from './PageParts.module.css';

/**
 * A hero with a photograph: the text on the pale sky (`children`, with the page's `#page-title`), the photograph fading
 * into it from the right on a wide screen and below the text on a narrow one. It is the page's largest element, so it
 * loads first. `sizes` and `quality` are set for a phone's slow connection, which the photograph shares with the scripts:
 * every density takes the 640 px file (52 kB on HMV AgriTrade, where a 3x screen took 140; architecture §11).
 * `photo`: without one (next/media.ts) the hero is its text alone. `overlay`: what is drawn over the photograph, a control
 * included (the text's row, as wide as the page, lets clicks through); `wave`: the brand's tone along its lower edge.
 */
export function PhotoHero({ photo, alt, overlay, wave = false, className, children }) {
  return (
    <section aria-labelledby="page-title" className={cn('relative isolate -mt-(--site-content-clearance) overflow-hidden', HERO_SKY)}>
      <div className={cn(WIDTH, 'pointer-events-none relative z-10')}>
        <div className={cn('pointer-events-auto flex flex-col items-start gap-5 pt-7 pb-8 lg:pt-8 lg:pb-16', photo && 'lg:w-[52%]', className)}>{children}</div>
      </div>
      {photo && (
        <div className="relative aspect-[16/11] w-full overflow-hidden sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:aspect-auto lg:w-[66%]">
          <Image
            src={photo.src}
            alt={alt}
            width={photo.width}
            height={photo.height}
            sizes="(max-width: 480px) and (min-resolution: 2.5dppx) 210px, (max-width: 480px) 300px, (max-width: 1023px) 100vw, 66vw"
            quality={50}
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className={cn(styles.photoFade, 'absolute inset-0 size-full object-cover')}
            style={{ objectPosition: photo.position }}
          />
          {overlay}
          {wave && <PhotoWave className="h-[16%] lg:h-[13%] lg:[mask-image:linear-gradient(to_right,transparent_12%,#000_44%)]" />}
        </div>
      )}
    </section>
  );
}
