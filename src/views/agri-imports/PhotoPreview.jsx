'use client';
import { LightboxPreview } from '@/components/common/Lightbox';
import { importPhotos } from '@/data/agriImportPhotos';
import Image from '@/lib/image';

/** A photograph of the page, whole, with its place and author. */
export function PhotoPreview({ lang, closeLabel }) {
  return (
    <LightboxPreview label={id => importPhotos[id].alt[lang]} closeLabel={closeLabel}>
      {id => {
        const photo = importPhotos[id];
        return (
          <figure className="grid justify-items-center gap-3">
            <Image src={photo.src} alt={photo.alt[lang]} width={photo.width} height={photo.height} sizes="100vw" className="max-h-[80dvh] w-auto max-w-[calc(100vw-2rem)] rounded-lg object-contain" />
            <figcaption className="text-center text-sm text-white">{photo.alt[lang]} · {photo.author} · {photo.licence}</figcaption>
          </figure>
        );
      }}
    </LightboxPreview>
  );
}
