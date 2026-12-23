'use client';
import { LightboxPreview } from '@/components/common/Lightbox';
import Image from '@/lib/image';

const LABEL = 'Packaging & Freight Evidence';

// The Packaging photo preview: the photo alone, whole in the window. `!`: the legacy `img { max-width: 100% }` is unlayered.
export function ImagePreview({ lang }) {
  return (
    <LightboxPreview label={() => LABEL} closeLabel={lang === 'vi' ? 'Đóng cửa sổ' : 'Close modal'}>
      {image => <Image src={image} alt={LABEL} sizes="(max-width: 1008px) calc(100vw - 48px), 960px" className="h-auto max-h-[calc(100dvh-48px)] w-auto max-w-[min(960px,calc(100vw-48px))]! rounded-xl" />}
    </LightboxPreview>
  );
}
