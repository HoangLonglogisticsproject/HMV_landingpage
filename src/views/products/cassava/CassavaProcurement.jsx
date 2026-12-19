import { cassavaEvidence } from '@/data/cassava/cassavaEvidence';
// First of the page's own modules, so the supply-evidence film's stylesheet precedes CassavaProcurement.module.css.
import { Applications, Evidence, Faq, FinalCta, Network, ProcessSteps, WhyHmv } from './sections';
import { ScopedPage } from './CassavaScoped';
import { ProcurementHero, SectionNav } from './Hero';
import { CommercialSupport, Guides, MarketFigures, MarketInsight } from './Market';
import { Quality } from './Quality';

// The cassava procurement page, for industrial buyers (CassavaProcurementContent): in its own chrome on the page-scoped
// pages (CassavaProcurementPage; Simplified Chinese: CassavaChinaView, Korean: CassavaKoreaView), in the site's on the
// EN/VI product page (ProductView). Each section takes its part of the page copy and nothing else; the copy of every
// language has one shape (data/cassava/cassavaChina.js, data/cassava/cassavaKorea.js, data/productPages.js), and an item whose icon
// depends on what it is carries a `key`, since the order differs between languages. Tailwind utilities on the HMV tokens
// (styles/index.css); `styles.heading` lets the utilities size the headings, which the legacy element rules would
// otherwise override (CassavaProcurement.module.css). The sections are in Hero.jsx, sections.jsx, Quality.jsx and
// Market.jsx; what they share in parts.jsx (Section, Checks, Amount) and classes.js (layout and type classes).

/**
 * The procurement page's body, whatever chrome surrounds it: the hero, the section strip, the sections in procurement
 * order, the buyer guides and the market intelligence block where the page has them (`content.guides`, `market`: the
 * Korean link block at the end, the China market figures after the supply network), the
 * Chinese commercial support (`content.support`) and the closing call to action. `content` is
 * the page copy; `lang`, the supply-evidence copy's language (data/cassava/cassavaEvidence.js: 'en', 'vi', 'zh', 'ko'); `source`
 * prefixes the analytics source of its calls to action (`en_hero`, `ko_rfq`…).
 */
export function CassavaProcurementContent({ content: c, lang, source, market }) {
  return (
    <>
      <ProcurementHero c={c} source={source} />
      <div className="bg-(--surface-light)">
        <SectionNav nav={c.sections} />
        <div className="-mt-7 divide-y divide-border/50">
          <Applications content={c.applications} />
          <WhyHmv content={c.why} />
          <Evidence evidence={cassavaEvidence} lang={lang} />
          <Quality quality={c.quality} tradeDesk={c.tradeDesk} />
          <Network network={c.network} figures={c.figures} />
          {market?.stats && <MarketFigures market={market} c={c} />}
          <ProcessSteps workflow={c.workflow} />
          <Faq faq={c.faq} />
          {c.guides && <Guides guides={c.guides} />}
          {market && !market.stats && <MarketInsight market={market} />}
        </div>
        {c.support && <CommercialSupport support={c.support} />}
        <FinalCta c={c} source={source} />
      </div>
    </>
  );
}

/**
 * A page-scoped cassava page in `locale` ('zh-CN', 'ko'): its own chrome (ScopedPage) around the procurement page's
 * body. The EN/VI page has the site's chrome instead (views/products/ProductView, inside SiteShell).
 */
export function CassavaProcurementPage({ content, locale, source, market }) {
  return (
    <ScopedPage c={content} locale={locale} source={source}>
      {/* The supply-evidence copy is keyed by language, without the region. */}
      <CassavaProcurementContent content={content} lang={locale.split('-')[0]} source={source} market={market} />
    </ScopedPage>
  );
}
