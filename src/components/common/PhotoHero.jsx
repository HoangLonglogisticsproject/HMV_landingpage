import Image from '@/lib/image';
import { cn } from '@/lib/utils';
import { PhotoWave } from './PhotoWave';
import { HERO_SKY, WIDTH } from './pageClasses';
import styles from './PageParts.module.css';

const SIZES = '(max-width: 480px) and (min-resolution: 2.5dppx) 210px, (max-width: 480px) 300px, (max-width: 1023px) 100vw, 66vw';

/** A block of the hero's text. Its row is as wide as the page and lets clicks through, to a control of the photograph. */
const HeroText = ({ half, row, className, children }) => (
  <div className={cn(WIDTH, 'pointer-events-none relative z-10', row)}>
    <div className={cn('pointer-events-auto flex flex-col items-start gap-5', half && 'lg:w-[52%]', className)}>{children}</div>
  </div>
);

/**
 * A hero with a photograph: the text on the pale sky (`children`, with the page's `#page-title`), the photograph fading
 * into it from the right on a wide screen and below the text on a narrow one. It is the page's largest element, so it
 * loads first. `sizes` and `quality` are set for a phone's slow connection, which the photograph shares with the scripts:
 * every density takes the 640 px file (52 kB on HMV Global AgriTrade, where a 3x screen took 140; architecture §11).
 * `photo`: without one (next/media.ts) the hero is its text alone. `overlay`: what is drawn over the photograph, a control
 * included; `wave`: the brand's tone along its lower edge. `rest`: the text that follows the photograph on a narrow screen, so that a
 * phone shows the photograph right under the title; on a wide screen it continues the column. `below`: another hero stands above this one
 * (features/gift-parcels/HomeEvent.jsx), whose photograph loads first; `quality`: 75 where faces are the subject; `labelledBy`: the id of the title, where it is not the page's own.
 */
export function PhotoHero({ photo, alt, overlay, wave = false, className, rest, below = false, labelledBy = 'page-title', sizes = SIZES, quality = 50, children }) {
  const half = Boolean(photo);
  return (
    <section aria-labelledby={labelledBy} className={cn('relative isolate -mt-(--site-content-clearance) overflow-hidden', HERO_SKY)}>
      <HeroText half={half} className={cn('pt-7 pb-8 lg:pt-8 lg:pb-16', rest && 'gap-2.5 pt-4 pb-0 lg:gap-5 lg:pb-0', className)}>{children}</HeroText>
      {photo && (
        <div className={cn('relative w-full overflow-hidden sm:aspect-[2/1] lg:absolute lg:inset-y-0 lg:right-0 lg:-z-10 lg:aspect-auto lg:w-[66%]', rest ? 'aspect-video' : 'aspect-[16/11]')}>
          <Image
            src={photo.src}
            alt={alt}
            width={photo.width}
            height={photo.height}
            sizes={sizes}
            quality={quality}
            loading={below ? 'lazy' : 'eager'}
            fetchPriority={below ? 'low' : 'high'}
            decoding="async"
            className={cn(styles.photoFade, 'absolute inset-0 size-full object-cover')}
            style={{ objectPosition: photo.position }}
          />
          {overlay}
          {wave && <PhotoWave className="h-[16%] lg:h-[13%] lg:[mask-image:linear-gradient(to_right,transparent_12%,#000_44%)]" />}
        </div>
      )}
      {rest && <HeroText half={half} row="max-lg:bg-white" className="gap-4 pt-4 pb-7 lg:gap-5 lg:pt-5 lg:pb-16">{rest}</HeroText>}
    </section>
  );
}
