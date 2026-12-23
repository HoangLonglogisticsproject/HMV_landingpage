import { cn } from '@/lib/utils';
import styles from './PageParts.module.css';

// The class strings of the ecosystem and corridor pages (PageParts.jsx), shared with the views that compose them; apart
// from the components so they refresh on their own (react-refresh). Tailwind utilities on the HMV tokens; `styles.heading`
// lets them size the headings.
export const WIDTH = 'mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10';
export const H1 = cn(styles.heading, 'max-w-[860px] text-[28px] leading-[1.25] font-bold text-balance text-navy sm:text-[36px] xl:text-[42px]');
export const H2 = cn(styles.heading, 'text-[22px] leading-[1.3] font-bold text-balance text-navy sm:text-2xl');
export const H3 = cn(styles.heading, 'text-base leading-snug font-semibold text-navy');
export const CARD = 'rounded-xl border border-border/70 bg-white';
export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const BUTTON = cn('inline-flex min-h-12 items-center gap-2 rounded-lg bg-brand px-6 py-2.5 text-[15px] font-semibold text-white hover:bg-brand-dark', FOCUS);
