import { cn } from '@/lib/utils';

/**
 * The lower edge of a photograph: a wave that hands over to the white below it, with a tapered band of the brand's tone,
 * after the swoosh of the HMV mark. Decorative; the parent is `relative` and clips.
 */
export function PhotoWave({ className }) {
  return (
    <svg viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true" className={cn('pointer-events-none absolute inset-x-0 -bottom-px h-[26%] w-full', className)}>
      <path className="fill-(--tone)" d="M0 16C70 -4 130 6 210 32C290 58 345 54 400 26V60H0Z" />
      <path className="fill-white" d="M0 18C70 0 130 12 208 40C288 66 345 62 400 38V60H0Z" />
    </svg>
  );
}
