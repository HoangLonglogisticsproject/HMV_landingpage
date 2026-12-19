import { quotationCopy as copy, quotationFacts as facts, quotationRows } from '@/data/articles/quotationExample';
import { cn } from '@/lib/utils';

// The hypothetical comparison of two supplier quotations (data/articles/quotationExample.js) where an article body has its
// `::quotation-example` block (features/articles/bundled.js). Server-rendered, no script. The table fits every width down to
// 320 px, so nothing scrolls: three columns, compact cell padding on a phone and labels that wrap. The caption names the
// figures as hypothetical and the note under the table says what they leave out. Utilities only: the legacy article rules
// style paragraphs, headings and lists, none of which is used here, and `figure` has a legacy margin, so the wrapper carries it.
const CELL = 'px-2 py-2.5 sm:px-3';
// Figures and the two scenario names stay on one line ("A — FOB", "Đã gồm"); the item labels wrap.
const NUMBER = 'text-right tabular-nums whitespace-nowrap';

/** `lang`: 'en' or 'vi'. */
export function QuotationExample({ lang, className }) {
  const l = lang === 'vi' ? 'vi' : 'en';
  return (
    <div className={cn('my-6 max-sm:-mx-5', className)}>
      <figure className="overflow-hidden rounded-xl border border-border/70 bg-white max-sm:rounded-none max-sm:border-x-0">
        <table className="w-full text-left text-[13px] sm:text-sm">
          <caption className="border-b border-border/60 bg-surface px-3 py-2.5 text-left text-xs font-semibold text-navy sm:text-[13px]">{copy.caption[l]}</caption>
          <thead className="text-xs text-navy sm:text-[13px]">
            <tr>
              {copy.head.map((label, i) => (
                <th key={label.en} scope="col" className={cn(CELL, 'align-bottom font-semibold', i === 0 ? 'text-left' : NUMBER)}>
                  {label[l]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60 border-t border-border/60">
            {quotationRows.map(row => (
              <tr key={row.id}>
                <th scope="row" className={cn(CELL, 'text-left font-normal text-ink')}>
                  {row.label[l]}
                </th>
                <td className={cn(CELL, NUMBER, 'text-ink')}>{row.a}</td>
                <td className={cn(CELL, NUMBER, row.b === null ? 'text-ink-muted' : 'text-ink')}>{row.b ?? copy.included[l]}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="border-t border-border/70 bg-surface/60 text-navy">
            <tr>
              <th scope="row" className={cn(CELL, 'text-left font-semibold')}>
                {copy.total[l]}
              </th>
              <td className={cn(CELL, NUMBER, 'font-semibold')}>{facts.totalA}</td>
              <td className={cn(CELL, NUMBER, 'font-semibold')}>{facts.totalB}</td>
            </tr>
          </tfoot>
        </table>
        <figcaption className="border-t border-border/60 px-3 py-2.5 text-xs leading-relaxed text-ink-muted">{copy.note[l]}</figcaption>
      </figure>
    </div>
  );
}
