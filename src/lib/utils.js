import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

// An image import is a { src, width, height } object in Next.js (and in unit tests, vitest.config.js); data modules store the URL.
export const assetSrc = image => (typeof image === 'string' ? image : image.src);
