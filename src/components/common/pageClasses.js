import { buttonVariants } from '@/components/ui/button-variants';
import { cn } from '@/lib/utils';
import styles from './PageParts.module.css';

// The class strings of the site's page system (PageParts.jsx), shared with the views that compose them; apart from the
// components so they refresh on their own (react-refresh). Tailwind utilities on the HMV tokens; `styles.heading` lets
// them size the headings.
export const WIDTH = 'mx-auto w-full max-w-[1240px] px-5 sm:px-6 lg:px-10';
export const H1 = cn(styles.heading, 'font-display text-[32px] leading-[1.16] font-extrabold text-balance text-navy sm:text-[42px] xl:text-[50px]');
export const H2 = cn(styles.heading, 'font-display text-[24px] leading-[1.25] font-bold text-balance text-navy sm:text-[30px]');
export const H3 = cn(styles.heading, 'font-display text-[17px] leading-snug font-bold text-navy');
export const LEAD = 'max-w-[720px] text-[16px] leading-[1.75] text-ink-muted sm:text-[17px]';
export const TEXT = 'text-[15px] leading-[1.7] text-ink-muted';
export const CARD = 'rounded-2xl border border-border/70 bg-white';
/** The heroes' ground: a pale sky, brighter to the upper right, that fades into the page. */
export const HERO_SKY = 'bg-[radial-gradient(90%_120%_at_100%_0%,var(--sky-deep)_0%,transparent_62%),linear-gradient(to_bottom,var(--sky),#ffffff)]';
export const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
/** An option of a form, its radio or checkbox inside: a whole finger wide, and blue once it is chosen. */
export const PILL = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-white px-3.5 py-2 text-[15px] leading-snug text-ink transition-colors hover:border-brand/60 has-data-[state=checked]:border-brand has-data-[state=checked]:bg-sky has-data-[state=checked]:text-navy';
// A link that acts as a button takes the look of the shadcn Button (components/ui/button-variants.js): the main action, the
// outlined one beside it, and a link in words. An element that is a button is a <Button>.
export const BUTTON = cn(buttonVariants({ size: 'pill' }));
export const BUTTON_SECONDARY = cn(buttonVariants({ variant: 'outline', size: 'pill' }));
export const TEXT_LINK = cn(buttonVariants({ variant: 'link', size: 'text' }));
