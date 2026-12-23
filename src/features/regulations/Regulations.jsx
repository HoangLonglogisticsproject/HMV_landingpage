import { ArrowRight, ArrowUpRight, FileText } from 'lucide-react';
import { Section } from '@/components/common/PageParts';
import { BUTTON, CARD, H3, TEXT_LINK, WIDTH } from '@/components/common/pageClasses';
import { regulationCopy, regulationGroups, regulations } from '@/data/regulations';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

const ALL = { en: 'All documents', vi: 'Xem tất cả văn bản' };

function Documents({ docs, lang }) {
  return (
    <ul className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {docs.map(d => {
        const date = d.issued || d.effective;
        return (
          <li key={d.id} className={cn(CARD, 'reg-card flex flex-col gap-3 p-6')}>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-[13px] text-ink-muted">
              <span className="font-semibold text-navy">{d.type[lang]}</span>
              {d.number && <span>{d.number}</span>}
              {date && <span>{date[lang]}</span>}
            </p>
            <h3 className={cn(H3, 'text-[16px]')}>{d.title[lang]}</h3>
            <p className="text-sm leading-relaxed text-ink-muted">{d.summary[lang]}</p>
            <div className="mt-auto pt-1">
              <a className={cn(TEXT_LINK, 'text-sm')} href={d.url} target="_blank" rel="noopener noreferrer">
                <FileText className="size-4" aria-hidden="true" />
                {regulationCopy[lang].view}
                <ArrowUpRight className="size-4" aria-hidden="true" />
              </a>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** The first `limit` documents in one section, with the way to all of them (the Insights page). */
export function RegulationsPreview({ lang, limit }) {
  const c = regulationCopy[lang];
  return (
    <Section id="regulations" title={c.title} text={c.note} band>
      <Documents docs={regulations.slice(0, limit)} lang={lang} />
      <Link className={TEXT_LINK} to="/regulations">
        {ALL[lang]}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </Section>
  );
}

/** The whole library, a section per group; the page's own heading introduces it. */
export function Regulations({ lang }) {
  const c = regulationCopy[lang];
  return (
    <>
      {regulationGroups.map((group, i) => (
        <Section key={group.id} id={group.id} title={group.label[lang]} band={i % 2 === 1}>
          <Documents docs={regulations.filter(d => d.group === group.id)} lang={lang} />
        </Section>
      ))}
      {/* Documents and quarantine questions go to the free-text logistics lane (customs & documentation), never the
          agricultural catalogue's form. */}
      <div className={cn(WIDTH, 'flex flex-col items-start gap-5 pb-4')}>
        <p className="max-w-[760px] text-sm leading-relaxed text-ink-muted">{c.note}</p>
        <Link to="/contact?service=logistics" className={BUTTON}>{c.ask}</Link>
      </div>
    </>
  );
}
