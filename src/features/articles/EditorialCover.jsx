import { own } from '@/lib/own';

// Editorial covers for articles without a picture (data/articles/commercialIntelligenceArticles.js `cover`): an original SVG drawing
// on the navy surface with a short localized title, 4:3 like the photographs and illustrations, drawn in CSS colours (no
// asset file). Editorial graphics, not documentary evidence. Decorative to assistive technology: the card's heading or the
// page's h1 names the article. `kind` comes from the bundled data; an unknown one draws nothing but the title.

// Two quotations side by side: one reduced to a large price figure, the other with its terms checked line by line.
function quotations() {
  return (
    <>
      <rect x="62" y="34" width="124" height="160" rx="10" className="fill-white/10 stroke-white/40" strokeWidth="2" />
      <rect x="80" y="54" width="58" height="8" rx="4" className="fill-white/50" />
      <rect x="80" y="84" width="88" height="40" rx="6" className="fill-white/25" />
      <rect x="80" y="142" width="70" height="6" rx="3" className="fill-white/20" />
      <rect x="80" y="160" width="48" height="6" rx="3" className="fill-white/20" />
      <rect x="214" y="34" width="124" height="160" rx="10" className="fill-white/10 stroke-white/40" strokeWidth="2" />
      <rect x="232" y="54" width="58" height="8" rx="4" className="fill-white/50" />
      {[86, 110, 134, 158].map(y => (
        <g key={y}>
          <path d={`M232 ${y} l5 5 l9 -10`} className="stroke-(--farm-green)" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="252" y={y - 3} width="68" height="6" rx="3" className="fill-white/40" />
        </g>
      ))}
    </>
  );
}

// Twelve months of a supply programme: one shipment a month, linked by a continuous line.
const MONTHS = Array.from({ length: 12 }, (_, i) => ({ x: 62 + (i % 6) * 48, y: i < 6 ? 40 : 116 }));
function supplyProgramme() {
  return (
    <>
      <path d="M82 64 H322 C352 64 352 140 322 140 H82" className="stroke-(--farm-green)" strokeWidth="3" fill="none" strokeLinecap="round" />
      {MONTHS.map(({ x, y }) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="40" height="48" rx="8" className="fill-navy stroke-white/40" strokeWidth="1.5" />
          <rect x={x + 12} y={y + 17} width="16" height="14" rx="2" className="fill-white/50" />
        </g>
      ))}
    </>
  );
}

// The drawings by cover kind: functions returning SVG elements, not components (nothing is created during render).
const DRAWINGS = { quotations, 'supply-programme': supplyProgramme };

/** @param {{ cover: { kind: string, title: string }, label: string }} props */
export function EditorialCover({ cover, label }) {
  const drawing = own(DRAWINGS, cover.kind)?.();
  return (
    <div aria-hidden="true" className="@container relative flex size-full flex-col justify-end bg-navy text-white">
      {drawing && (
        <svg viewBox="0 0 400 300" focusable="false" className="absolute inset-0 size-full">
          {drawing}
        </svg>
      )}
      <div className="relative px-[6%] pb-[6%]">
        <p className="text-[clamp(0.625rem,3cqw,0.875rem)] font-semibold tracking-[0.12em] text-white/70 uppercase">{label}</p>
        <p className="mt-1 font-['Plus_Jakarta_Sans'] text-[clamp(1.125rem,7cqw,2.5rem)] leading-tight font-bold">{cover.title}</p>
      </div>
    </div>
  );
}
