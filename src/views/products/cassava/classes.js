import { cn } from '@/lib/utils';
import styles from './CassavaProcurement.module.css';

// The layout and type classes the cassava procurement page's sections share (CassavaProcurement.jsx).

export const WIDTH = 'mx-auto w-full max-w-[1240px] px-4 sm:px-6 lg:px-10';
export const H2 = cn(styles.heading, 'text-[22px] leading-[1.3] font-bold text-balance text-navy sm:text-2xl');
export const H3 = cn(styles.heading, 'text-base leading-snug font-semibold text-navy');
export const CARD = 'rounded-xl border border-border/70 bg-white';
export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const PRIMARY = 'h-12 rounded-lg px-6 text-[15px] font-semibold text-white has-[>svg]:px-6';
