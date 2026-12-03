import { tradeSolutions } from '@/data/tradeSolutions';
import styles from './TradeSolutions.module.css';

const capabilityName = (key, lang) => tradeSolutions.capabilities.items.find(c => c.key === key).name[lang];

// The seven steps of a trade, each labelled with the capability it applies, with what HMV does, what the buyer brings and
// the expected output. Step 4, the negotiation of commercial terms, is the core capability: on a wide screen it spans the
// row between the three sourcing steps and the three that follow, on the navy surface.
function Step({ step, index, lang }) {
  const p = tradeSolutions.process;
  const core = step.capability === 'negotiation';
  return (
    <li className={core ? 'rounded-2xl bg-navy p-6 text-white min-[901px]:col-span-3 min-[901px]:p-8' : 'rounded-2xl border border-navy/10 bg-white p-6'}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`grid size-9 place-items-center rounded-full text-sm font-bold ${core ? 'bg-white text-navy' : 'bg-brand/10 text-brand'}`} aria-hidden="true">{index + 1}</span>
        <span className={`text-xs font-semibold tracking-[0.08em] uppercase ${core ? 'text-white/75' : 'text-brand'}`}>{capabilityName(step.capability, lang)}</span>
        {core && <span className="rounded-full bg-(--farm-green) px-2.5 py-0.5 text-xs font-semibold text-navy">{p.labels.core[lang]}</span>}
      </div>
      <h3 className={`${styles.heading} mt-3 font-['Plus_Jakarta_Sans'] text-lg leading-snug font-bold ${core ? 'text-white' : 'text-navy'}`}>{step.title[lang]}</h3>
      <dl className={`mt-3 grid gap-2 text-sm leading-relaxed ${core ? 'text-white/85 min-[901px]:grid-cols-3 min-[901px]:gap-6' : 'text-ink-muted'}`}>
        {[['hmv', step.hmv], ['buyer', step.buyer], ['output', step.output]].map(([key, text]) => (
          <div key={key}>
            <dt className={`font-semibold ${core ? 'text-white' : 'text-ink'}`}>{p.labels[key][lang]}</dt>
            <dd>{text[lang]}</dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

export function TradeProcess({ lang }) {
  const p = tradeSolutions.process;
  return (
    <section id="how-we-organise" aria-labelledby="how-we-organise-title" className={`${styles.anchor} py-14 min-[901px]:py-20`}>
      <div className="content-width">
        <h2 id="how-we-organise-title" className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-2xl leading-tight font-bold text-navy min-[901px]:text-3xl`}>{p.title[lang]}</h2>
        <p className="mt-3 max-w-[70ch] text-ink-muted">{p.intro[lang]}</p>
        <ol className="mt-8 grid gap-4 min-[901px]:grid-cols-3">
          {p.steps.map((step, index) => <Step key={step.title.en} step={step} index={index} lang={lang} />)}
        </ol>
        <p className="mt-6 text-sm text-ink-muted">{p.note[lang]}</p>
      </div>
    </section>
  );
}
