import { ArrowDown, ArrowRight, ArrowUpRight, Globe2 } from 'lucide-react';
import { Link } from '@/lib/navigation';
import Image from '@/lib/image';
import { photos } from '@/data/hmv';
import { tradeSolutions } from '@/data/tradeSolutions';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { ScopeColumns, Section } from '@/components/common/PageParts';
import { IntentCtas } from '@/features/trade-desk/PageCta';
import { TradeDeskButton } from '@/features/trade-desk/TradeDeskButton';
import { ProductPortfolio } from './ProductPortfolio';
import { TradeProcess } from './TradeProcess';
import styles from './TradeSolutions.module.css';

const H2 = `${styles.heading} font-['Plus_Jakarta_Sans'] text-2xl leading-tight font-bold min-[901px]:text-3xl`;

// The hero: the value proposition, the two ways on (a sourcing request on the Trade Desk, the steps below), the leadership's
// experience and an approved documentary photograph (HMV's own, already on the home page). On a wide screen the photograph
// is the largest element above the fold, so it loads first; on a phone it follows the calls to action.
function Hero({ lang }) {
  const h = tradeSolutions.hero;
  const [first, second] = h.title[lang];
  return (
    <section className="border-b border-navy/10 bg-[linear-gradient(180deg,rgb(0_41_123/0.05)_0%,rgb(248_250_252/0)_100%)] py-10 min-[901px]:py-16">
      <div className="content-width grid items-center gap-10 min-[901px]:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-brand">
            <Globe2 size={14} aria-hidden="true" />
            {h.badge[lang]}
          </p>
          <h1 className={`${styles.heading} mt-5 font-['Plus_Jakarta_Sans'] text-[clamp(2.1rem,5vw,3.6rem)] leading-[1.08] font-extrabold text-navy`}>
            {first}{' '}
            <span className="bg-[linear-gradient(135deg,#00297b_0%,#0284c7_60%,#059669_100%)] bg-clip-text text-transparent">{second}</span>
          </h1>
          <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-ink-muted">{h.lead[lang]}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            {/* The label wraps below about 340 px instead of widening the column (it is 306 px on one line). */}
            <TradeDeskButton size="lg" variant="brand" mode="sourcing" source="trade_solutions_hero" className="h-auto min-h-10 shrink py-2 text-center whitespace-normal">
              {h.primary[lang]}
              <ArrowUpRight size={17} />
            </TradeDeskButton>
            <a href="#how-we-organise" className="inline-flex items-center gap-1.5 font-semibold text-brand hover:text-brand-dark">
              {h.secondary[lang]}
              <ArrowDown size={16} aria-hidden="true" />
            </a>
          </div>
          <p className="mt-8 grid gap-1 border-t border-navy/10 pt-5 text-sm text-ink-muted">
            <strong className="text-navy">{h.figures[lang]}</strong>
            <span>{h.figuresLabel[lang]}</span>
            <Link to="/about" className="inline-flex w-fit items-center gap-1 font-semibold text-brand hover:text-brand-dark">
              {h.about[lang]}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </p>
        </div>
        <figure>
          <Image
            src={photos.discussion}
            alt={h.photoAlt[lang]}
            width={900}
            height={1600}
            sizes="(max-width: 900px) calc(100vw - 40px), 460px"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="aspect-[4/3] w-full rounded-[14px] object-cover object-[50%_66%] min-[901px]:aspect-[4/5]"
          />
          <figcaption className="mt-2 text-xs text-ink-muted">{h.caption[lang]}</figcaption>
        </figure>
      </div>
    </section>
  );
}

// The five capabilities: the value in one line each; the steps below show how they are applied.
function Capabilities({ lang }) {
  const c = tradeSolutions.capabilities;
  return (
    <section id="capabilities" aria-labelledby="capabilities-title" className="bg-navy py-14 text-white min-[901px]:py-16">
      <div className="content-width">
        <h2 id="capabilities-title" className={`${H2} text-white`}>{c.title[lang]}</h2>
        <p className="mt-3 text-white/75">{c.intro[lang]}</p>
        <ul className="mt-8 grid gap-6 min-[600px]:grid-cols-2 min-[901px]:grid-cols-5">
          {c.items.map(item => (
            <li key={item.key} className="border-t border-white/20 pt-4">
              <h3 className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-base leading-snug font-bold text-white`}>{item.name[lang]}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/75">{item.line[lang]}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// The intended audiences, each with the existing page it leads to (not a list of customers).
function Audiences({ lang }) {
  const a = tradeSolutions.audiences;
  return (
    <section id="who-we-work-with" aria-labelledby="who-we-work-with-title" className="py-14 min-[901px]:py-20">
      <div className="content-width">
        <h2 id="who-we-work-with-title" className={`${H2} text-navy`}>{a.title[lang]}</h2>
        <p className="mt-3 max-w-[70ch] text-ink-muted">{a.intro[lang]}</p>
        <ul className="mt-8 grid gap-4 min-[600px]:grid-cols-2 min-[901px]:grid-cols-4">
          {a.items.map(item => (
            <li key={item.key} className="flex flex-col rounded-2xl border border-navy/10 bg-white p-6">
              <h3 className={`${styles.heading} font-['Plus_Jakarta_Sans'] text-lg leading-snug font-bold text-navy`}>{item.name[lang]}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">{item.who[lang]}</p>
              <p className="mt-3 text-sm leading-relaxed text-ink">{item.needs[lang]}</p>
              <Link to={item.href} className="mt-auto inline-flex items-center gap-1 pt-4 text-sm font-semibold text-brand hover:text-brand-dark">
                {item.link[lang]}
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// Direct negotiation in Chinese: the capability in the page's language, with the existing Simplified Chinese procurement
// page (a page-scoped locale: a plain link, never localized into /vi). No client, office or contract in China is stated.
function ChineseNegotiation({ lang }) {
  const c = tradeSolutions.chinese;
  return (
    <section aria-labelledby="chinese-negotiation-title" className="bg-navy py-14 text-white">
      <div className="content-width max-w-[880px]">
        <p className="text-xs font-bold tracking-[0.12em] text-white/70">{c.eyebrow[lang]}</p>
        <h2 id="chinese-negotiation-title" className={`${H2} mt-3 text-white`}>{c.title[lang]}</h2>
        <p className="mt-4 text-lg leading-relaxed text-white/85">{c.text[lang]}</p>
        <a href="/zh-cn/cassava-chips" hrefLang="zh-CN" className="mt-6 inline-flex items-center gap-1.5 font-semibold text-white underline-offset-4 hover:underline">
          {c.link[lang]}
          <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}

// How HMV's role is set (for each trade, in writing) and what a buyer can review before talking to HMV.
function RoleAndEvidence({ lang }) {
  const { role, evidence } = tradeSolutions;
  return (
    <section className="py-14 min-[901px]:py-20">
      <div className="content-width grid gap-10 min-[901px]:grid-cols-2">
        <div>
          <h2 className={`${H2} text-navy`}>{role.title[lang]}</h2>
          {role.paragraphs.map(text => <p key={text.en} className="mt-4 leading-relaxed text-ink-muted">{text[lang]}</p>)}
        </div>
        <div>
          <h2 className={`${H2} text-navy`}>{evidence.title[lang]}</h2>
          <ul className="mt-4 grid gap-3">
            {evidence.links.map(link => (
              <li key={link.href}>
                <Link to={link.href} className="inline-flex items-start gap-2 font-medium text-brand hover:text-brand-dark">
                  <ArrowRight size={16} className="mt-1" aria-hidden="true" />
                  {link.label[lang]}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-5 text-sm text-ink-muted">{evidence.note[lang]}</p>
        </div>
      </div>
    </section>
  );
}

// Who performs each part of the line's work: HMV, the HMV ecosystem, independent partners (data/ecosystem/ecosystem.js).
function Scope({ lang }) {
  const e = ecosystem(lang);
  const line = e.lines.find(entry => entry.id === 'sourcing-trade');
  const s = tradeSolutions.scope;
  return (
    <Section id="who-does-what" title={s.title[lang]} text={s.text[lang]}>
      <ScopeColumns items={line.scope} labels={e.labels} />
    </Section>
  );
}

// The closing: one call to action per need, each to the intake that takes it: a sourcing request (any product), the
// agricultural catalogue, a logistics inquiry.
function Closing({ lang }) {
  const c = tradeSolutions.closing;
  const { intents } = ecosystem(lang);
  return (
    <section aria-labelledby="trade-closing-title" className="border-t border-navy/10 bg-brand/5 py-14">
      <div className="content-width flex flex-col gap-6 min-[901px]:flex-row min-[901px]:items-center min-[901px]:justify-between">
        <div>
          <h2 id="trade-closing-title" className={`${H2} text-navy`}>{c.title[lang]}</h2>
          <p className="mt-3 max-w-[60ch] text-ink-muted">{c.text[lang]}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <IntentCtas intents={[intents[1], intents[0], intents[2]]} source="trade_solutions" />
        </div>
      </div>
    </section>
  );
}

// Trade Solutions page body, shared by both builds: the Sourcing & International Trade line: what HMV brings to an
// international trade, who does what, how a trade is organised (copy: data/tradeSolutions.js), then the agricultural
// portfolio.
export function TradeSolutionsView({ lang }) {
  return (
    <>
      <Hero lang={lang} />
      <Capabilities lang={lang} />
      <Scope lang={lang} />
      <Audiences lang={lang} />
      <TradeProcess lang={lang} />
      <ChineseNegotiation lang={lang} />
      <RoleAndEvidence lang={lang} />
      <ProductPortfolio lang={lang} />
      <Closing lang={lang} />
    </>
  );
}
