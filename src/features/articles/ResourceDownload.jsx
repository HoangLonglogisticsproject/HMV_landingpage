import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supplierQuotationChecklist as resource } from '@/data/articles/resources';
import styles from './ResourceDownload.module.css';

// The supplier quotation checklist (data/articles/resources.js) where an article body has its `::resource-download` block
// (features/articles/bundled.js): a card with what the resource is and the download. The download is the file itself, from
// the site's own origin: a plain link with the `download` attribute, no form, no e-mail, no script, no request to an API and
// no tracking. Server-rendered. HMV Deep Blue carries the card (preview header, heading, button) and Farm Green supports it
// (the eyebrow, the ticks). The preview is decorative; the heading and the button carry the meaning.

// A small spreadsheet: a header band and four rows, three ticked and one still to do, for the checklist's own look.
const ROWS = [32, 46, 60, 74];

function SheetPreview() {
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 72 92" className="h-[72px] w-14 shrink-0 sm:h-[92px] sm:w-[72px]">
      <rect x=".5" y=".5" width="71" height="91" rx="9.5" fill="#fff" stroke="var(--border)" />
      <path d="M.5 10A9.5 9.5 0 0 1 10 .5h52A9.5 9.5 0 0 1 71.5 10v14H.5z" fill="var(--deep-blue)" />
      <rect x="9" y="9.75" width="24" height="5" rx="2.5" fill="#fff" />
      <rect x="39" y="9.75" width="10" height="5" rx="2.5" fill="#fff" opacity=".55" />
      <rect x="53" y="9.75" width="10" height="5" rx="2.5" fill="#fff" opacity=".55" />
      {ROWS.map((y, i) => (
        <g key={y}>
          {i < 3 ? (
            <>
              <rect x="9" y={y} width="8" height="8" rx="2" fill="var(--farm-green)" />
              <path d={`M10.9 ${y + 4.2}l1.8 1.8 3.2-3.6`} fill="none" stroke="#fff" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <rect x="9.5" y={y + 0.5} width="7" height="7" rx="1.75" fill="#fff" stroke="var(--border)" />
          )}
          <rect x="22" y={y + 2} width="22" height="4" rx="2" fill="var(--deep-blue)" opacity=".24" />
          <rect x="49" y={y + 2} width="14" height="4" rx="2" fill="var(--deep-blue)" opacity=".1" />
          {i < 3 && <path d={`M9 ${y + 11}H63`} stroke="var(--border)" strokeWidth=".75" opacity=".7" />}
        </g>
      ))}
    </svg>
  );
}

/** `lang`: 'en' or 'vi'. */
export function ResourceDownload({ lang }) {
  const l = lang === 'vi' ? 'vi' : 'en';
  return (
    <aside
      aria-labelledby="resource-title"
      className="my-10 flex flex-col gap-5 rounded-2xl border border-deep-blue/15 bg-surface p-5 shadow-[0_14px_34px_-24px_rgb(0_29_89/0.5)] sm:flex-row sm:items-center sm:gap-7 sm:p-7"
    >
      <SheetPreview />
      <div className="flex min-w-0 flex-col gap-3">
        <div className={`${styles.eyebrow} text-[11px] leading-snug font-bold text-(--farm-green-ink)`}>{resource.eyebrow[l]}</div>
        <h3 id="resource-title" className={`${styles.title} text-navy`}>
          {resource.title[l]}
        </h3>
        <p className={`${styles.text} text-ink-muted`}>{resource.description[l]}</p>
        <div className="mt-1 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
          <Button asChild variant="brand" size="lg" className="h-auto min-h-12 rounded-xl bg-deep-blue px-6 py-3 text-center text-[15px] font-semibold whitespace-normal hover:bg-navy max-sm:w-full">
            <a href={resource.href} download={resource.fileName} type={resource.type}>
              <Download size={18} aria-hidden="true" />
              {resource.button[l]}
            </a>
          </Button>
          <span className="text-[13px] leading-snug text-ink-muted">{resource.note[l]}</span>
        </div>
      </div>
    </aside>
  );
}
