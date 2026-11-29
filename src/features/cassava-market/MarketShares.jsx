import { chinaChipImports as data, chinaChipImportsCopy, formatMarket } from '@/data/cassavaChinaMarket';
import { RichText } from '@/features/articles/RichText';
import { cn } from '@/lib/utils';

// China's dried cassava chips imports by origin, January–September 2025 and 2026 (data/cassavaChinaMarket.js): a table
// whose share cells carry a bar. The table is the data and its text alternative; the bars are decoration on a plain
// 0–100% scale (the scale is the market, never stretched to the largest value). Server-rendered, no chart library. On a
// phone the table scrolls inside its own labelled region, so the page never scrolls sideways.
const BAR = ['bg-slate-400', 'bg-brand'];

function Share({ value, text, tone }) {
  return (
    <td className="px-3 py-2.5 align-middle">
      <span className="flex min-w-28 flex-col gap-1">
        <span className="font-semibold tabular-nums text-navy">{text}</span>
        <span aria-hidden="true" className="block h-1.5 rounded-full bg-slate-100">
          <span className={cn('block h-full rounded-full', tone)} style={{ width: `${value}%` }} />
        </span>
      </span>
    </td>
  );
}

/**
 * An article body with the share table where its `['market']` block stands (features/articles/bundled.js): the text
 * before it, the table, the text after it. A body without the block renders as it is, so CMS content is unaffected.
 */
export function MarketBody({ doc, lang }) {
  const blocks = doc.content ?? [];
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
  const copy = chinaChipImportsCopy[lang];
  const fmt = formatMarket(lang);
  return (
    <figure className={cn('my-6 overflow-hidden rounded-xl border border-border/70 bg-white', className)}>
      <div role="region" aria-label={copy.caption} tabIndex={0} className="overflow-x-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand">
        <table className="w-full min-w-160 text-left text-sm">
          <caption className="sr-only">{copy.caption}</caption>
          <thead className="bg-surface text-[13px] text-navy">
            <tr>
              {copy.head.map((label, i) => (
                <th key={label} scope="col" className={cn('px-3 py-2.5 font-semibold', i > 2 && 'text-right')}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {data.origins.map(origin => (
              <tr key={origin.id}>
                <th scope="row" className="px-3 py-2.5 font-medium text-ink">
                  {copy.names[origin.id]}
                </th>
                {origin.share.map((value, i) => (
                  <Share key={BAR[i]} value={value} text={fmt.share(value)} tone={BAR[i]} />
                ))}
                <td className="px-3 py-2.5 text-right tabular-nums text-ink">{fmt.tonnes(origin.tonnes)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums text-ink">{fmt.change(origin.yoy)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border/70 bg-surface/60 text-ink">
            <tr>
              <th scope="row" className="px-3 py-2.5 font-medium">
                {copy.total}
              </th>
              <td className="px-3 py-2.5 tabular-nums">{fmt.share(100)}</td>
              <td className="px-3 py-2.5 tabular-nums">{fmt.share(100)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{fmt.tonnes(data.total.tonnes)}</td>
              <td className="px-3 py-2.5 text-right tabular-nums">{fmt.change(data.total.yoy)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <figcaption className="border-t border-border/60 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">{copy.note}</figcaption>
    </figure>
  );
}
