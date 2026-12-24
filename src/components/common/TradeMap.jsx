import { WORLD_LAND } from './worldLand';

// The three trade corridors on the map, and nothing more: the Vietnam–Cambodia hub, open-ended lines to buyers abroad (no
// target market is named or pinned), and the U.S. – Vietnam corridor dashed, as it is in development. Decorative: the
// corridors themselves are in the text beside it. On a phone the map keeps its scale and shows its middle,
// with the two labels leaning inwards so its edge cuts neither.
const HUB = [374, 222];
const US = [748, 150];
// Buyers abroad: lines that leave the hub and fade out before any coast.
const OUTWARD = [
  { d: `M${HUB}Q250 60 108 112`, to: [108, 112] },
  { d: `M${HUB}Q300 130 214 178`, to: [214, 178] },
  { d: `M${HUB}Q392 168 440 146`, to: [440, 146] },
  { d: `M${HUB}Q470 238 512 330`, to: [512, 330] },
];
const LABELS = {
  en: { hub: 'Vietnam & Cambodia', us: 'United States', proposed: 'In development' },
  vi: { hub: 'Việt Nam & Campuchia', us: 'Hoa Kỳ', proposed: 'Đang phát triển' },
};
const at = ([x, y]) => ({ left: `${x / 10}%`, top: `${(y / 398) * 100}%` });
const TAG = 'absolute rounded-full bg-white px-3 py-1 text-[12px] font-semibold whitespace-nowrap text-navy shadow-[0_6px_16px_-8px_rgb(0_41_123/.5)] sm:text-[13px]';

export function TradeMap({ lang, className }) {
  const t = LABELS[lang];
  return (
    <div aria-hidden="true" className={className}>
      <div className="relative left-1/2 w-full min-w-[520px] -translate-x-1/2">
        <svg viewBox="0 0 1000 398" fill="none" className="block w-full text-brand">
          <defs>
            {OUTWARD.map(({ to }, i) => (
              <linearGradient key={to.join()} id={`corridor-${i}`} gradientUnits="userSpaceOnUse" x1={HUB[0]} y1={HUB[1]} x2={to[0]} y2={to[1]}>
                <stop offset="0" stopColor="currentColor" />
                <stop offset="0.55" stopColor="currentColor" stopOpacity="0.75" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          <path d={WORLD_LAND} className="fill-[#bcdaf6]" />
          {OUTWARD.map(({ d, to }, i) => <path key={to.join()} d={d} stroke={`url(#corridor-${i})`} strokeWidth="2.4" strokeLinecap="round" />)}
          <path d={`M${US}Q560 20 ${HUB}`} stroke="currentColor" strokeWidth="2" strokeDasharray="3 8" strokeLinecap="round" opacity="0.8" />
          <circle cx={HUB[0]} cy={HUB[1]} r="17" fill="currentColor" opacity="0.16" />
          <circle cx={HUB[0]} cy={HUB[1]} r="7.5" fill="currentColor" stroke="#fff" strokeWidth="2.5" />
          <circle cx={US[0]} cy={US[1]} r="6" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
        </svg>
        <span className={`${TAG} -translate-x-[40%] translate-y-4 sm:-translate-x-1/2`} style={at(HUB)}>{t.hub}</span>
        <span className={`${TAG} -translate-x-[88%] translate-y-3.5 sm:-translate-x-1/2`} style={at(US)}>
          {t.us}
          <span className="block text-[11px] font-medium text-amber-800">{t.proposed}</span>
        </span>
      </div>
    </div>
  );
}
