import { chinaChipImports as data, chinaChipImportsCopy, formatMarket } from '@/data/cassavaChinaMarket';
import { RichText } from '@/features/articles/RichText';
import { cn } from '@/lib/utils';

// China's dried cassava chips imports by origin, January–September 2025 and 2026 (data/cassavaChinaMarket.js): a table
// whose share cells carry a bar. The table is the data and its text alternative; the bars are decoration on a plain
// 0–100% scale (the scale is the market, never stretched to the largest value). Server-rendered, no chart library.
// The table fits every width down to 320 px, so there is nothing to scroll and no scroll region to reach by keyboard in
// any browser: four columns (origin, the two shares, the volume with its change beneath), compact cell padding on a
// phone, header labels that wrap.
const BAR = ['bg-slate-400', 'bg-brand'];
const CELL = 'px-2 py-2.5 sm:px-3';

function Share({ value, text, tone }) {
  return (
    <td className={cn(CELL, 'align-middle')}>
      <span className="flex flex-col gap-1">
        <span className="font-semibold tabular-nums text-navy">{text}</span>
        <span aria-hidden="true" className="block h-1.5 rounded-full bg-slate-100">
          <span className={cn('block h-full rounded-full', tone)} style={{ width: `${value}%` }} />
        </span>
      </span>
    </td>
  );
}

/** The volume, with its year-on-year change beneath. */
function Volume({ tonnes, change, copy, fmt }) {
  return (
    <td className={cn(CELL, 'text-right tabular-nums text-ink')}>
      <span className="block">{fmt.tonnes(tonnes)}</span>
      <span className="block text-xs text-ink-muted">{copy.change(fmt.change(change))}</span>
    </td>
  );
}

/**
 * An article body with the share table where its `['market']` block stands (features/articles/bundled.js): the text
 * before it, the table, the text after it. A body without the block renders as it is, so CMS content is unaffected.
 */
export function MarketBody({ doc, lang }) {
  // `doc` is null when a CMS article has no body: nothing to render, as before.
  const blocks = doc?.content ?? [];
  const at = blocks.findIndex(node => node.type === 'marketShares');
  if (at < 0) return <RichText doc={doc} />;
  return (
    <>
      <RichText doc={{ ...doc, content: blocks.slice(0, at) }} />
      <MarketShares lang={lang} />
      <RichText doc={{ ...doc, content: blocks.slice(at + 1) }} />
    </>
  );
}

/** `lang`: 'en', 'vi' or 'zh-CN'. */
export function MarketShares({ lang, className }) {
  // The wrapper carries the margins (the legacy `figure { margin: 0 }` rule would win over utilities on the figure): edge
  // to edge on a phone, past the article column's 20 px gutters, so the four columns have the full screen width.
  return (
    <div className={cn('my-6 max-sm:-mx-5', className)}>
      <Figure copy={chinaChipImportsCopy[lang]} fmt={formatMarket(lang)} />
    </div>
  );
}

function Figure({ copy, fmt }) {
  return (
    <figure className="overflow-hidden rounded-xl border border-border/70 bg-white max-sm:rounded-none max-sm:border-x-0">
      <table className="w-full text-left text-[13px] sm:text-sm">
        <caption className="sr-only">{copy.caption}</caption>
        <thead className="bg-surface text-xs text-navy sm:text-[13px]">
          <tr>
            {copy.head.map((label, i) => (
              <th key={label} scope="col" className={cn(CELL, 'align-bottom font-semibold', i === 3 && 'text-right')}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border/60">
          {data.origins.map(origin => (
            <tr key={origin.id}>
              <th scope="row" className={cn(CELL, 'font-medium text-ink')}>
                {copy.names[origin.id]}
              </th>
              {origin.share.map((value, i) => (
                <Share key={BAR[i]} value={value} text={fmt.share(value)} tone={BAR[i]} />
              ))}
              <Volume tonnes={origin.tonnes} change={origin.yoy} copy={copy} fmt={fmt} />
            </tr>
          ))}
        </tbody>
        <tfoot className="border-t border-border/70 bg-surface/60 text-ink">
          <tr>
            <th scope="row" className={cn(CELL, 'font-medium')}>
              {copy.total}
            </th>
            <td className={cn(CELL, 'tabular-nums')}>{fmt.share(100)}</td>
            <td className={cn(CELL, 'tabular-nums')}>{fmt.share(100)}</td>
            <Volume tonnes={data.total.tonnes} change={data.total.yoy} copy={copy} fmt={fmt} />
          </tr>
        </tfoot>
      </table>
      <figcaption className="border-t border-border/60 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">{copy.note}</figcaption>
    </figure>
  );
}
