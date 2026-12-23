'use client';
import { LightboxPreview } from '@/components/common/Lightbox';
import Image from '@/lib/image';

// The supply-evidence photograph at full frame: the same optimized file as the grid, whole, fitted to the viewport, with its
// caption. `!`: the legacy `img { max-width: 100% }` is unlayered.
export function SupplyEvidencePreview({ closeLabel }) {
  return (
    <LightboxPreview label={image => image.caption} closeLabel={closeLabel}>
      {image => (
        <figure className="flex flex-col items-center gap-3.5">
          <Image src={image.src} width={image.width} height={image.height} sizes="(max-width: 1140px) calc(100vw - 40px), 1100px" alt={image.alt} className="h-auto max-h-[calc(100dvh-150px)] w-auto max-w-[min(1100px,calc(100vw-40px))]! rounded-lg object-contain" />
          <figcaption className="max-w-[min(640px,calc(100vw-40px))] text-center text-sm leading-normal text-slate-200">{image.caption}</figcaption>
        </figure>
      )}
    </LightboxPreview>
  );
}
