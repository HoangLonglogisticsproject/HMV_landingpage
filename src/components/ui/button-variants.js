import { cva } from "class-variance-authority";

// The look of every button, and of every link that acts as one: <Button>, or `buttonVariants()` on a link in a page the server
// renders (components/common/pageClasses.js). Apart from button.jsx so that such a page does not load Radix for a class name.
// The variants and sizes are shadcn's; HMV's own are the hover, focus and outline colours, the inversion inside the deep-blue
// closing band (`data-band`, PageParts CtaBand), and the sizes `pill` (a page's call to action), `chip` and `text`.
export const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-60 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-brand-dark in-data-band:bg-white in-data-band:text-navy in-data-band:hover:bg-sky-deep in-data-band:focus-visible:outline-white",
        destructive: "bg-destructive text-white hover:bg-destructive/90",
        outline:
          "border border-brand/60 bg-white text-navy hover:border-brand hover:bg-sky in-data-band:border-white/55 in-data-band:bg-transparent in-data-band:text-white in-data-band:hover:border-white in-data-band:hover:bg-white/12 in-data-band:focus-visible:outline-white",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-brand underline-offset-4 hover:underline",
      },
      size: {
        default: "h-9 px-4 py-2 has-[>svg]:px-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg]:px-2.5",
        lg: "h-10 px-6 has-[>svg]:px-4",
        icon: "size-9",
        "icon-sm": "size-8",
        "icon-lg": "size-10",
        /* A long label wraps instead of widening a phone's page. */
        pill: "min-h-12 shrink rounded-full px-6 py-2.5 text-center text-[15px] leading-snug font-semibold whitespace-normal",
        chip: "min-h-10 shrink rounded-full px-4 py-2 text-left font-normal whitespace-normal",
        text: "w-fit shrink justify-start gap-1.5 rounded-sm text-[15px] font-semibold whitespace-normal",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);
