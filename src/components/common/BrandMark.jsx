import { Boxes, Leaf, PackageSearch, Stamp } from 'lucide-react';
import { PARENT } from '@/data/ecosystem/architecture';
import { cn } from '@/lib/utils';

// How a business brand appears everywhere: "HMV Global" in the parent's navy, its own name in its tone, and a plain pictogram.
// Not a logo: the only logo is HMV Global's (BrandLogo). The tone comes from the `data-brand` ancestor (styles/index.css).
const ICONS = { 'agri-trade': Leaf, 'border-trade': Stamp, sourcing: PackageSearch, 'commerce-network': Boxes };

export function BrandIcon({ id, className }) {
  const Icon = ICONS[id];
  return (
    <span aria-hidden="true" className={cn('grid size-12 shrink-0 place-items-center rounded-full bg-(--tone-wash) text-(--tone-ink) ring-1 ring-(--tone)/35', className)}>
      <Icon className="size-[46%]" strokeWidth={1.9} />
    </span>
  );
}

/** "HMV Global AgriTrade": the parent's name, then the brand's. `short`: the brand's alone, only beside the parent's logo (the menu). */
export function BrandName({ name, short = false }) {
  return (
    <>
      {!short && <span className="text-navy">{PARENT}</span>}
      <span className="text-(--tone-ink)">{name.slice(PARENT.length + Number(short))}</span>
    </>
  );
}
