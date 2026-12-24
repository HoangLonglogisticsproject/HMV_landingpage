import { ArrowRight, Award, Briefcase, Check, GraduationCap, Plane, ShieldCheck } from 'lucide-react';
import { CtaBand, PointColumns, Section } from '@/components/common/PageParts';
import { BUTTON, CARD, H3, TEXT } from '@/components/common/pageClasses';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';

// Icons are presentation: assigned by position, whatever the CMS team order is.
const LEADER_ICONS = [GraduationCap, ShieldCheck, Briefcase, Plane];

function Vision({ vision }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <h3 className={cn(H3, 'text-brand')}>{vision.label}</h3>
        <blockquote className="font-display text-[22px] leading-[1.45] font-semibold text-balance text-navy sm:text-[28px]">&ldquo;{vision.quote}&rdquo;</blockquote>
      </div>
      <div className="flex flex-col gap-3 border-l-2 border-brand/50 pl-5">
        <h3 className={H3}>{vision.goalTitle}</h3>
        <p className={TEXT}>{vision.goalText}</p>
        <ul className="flex flex-wrap gap-2">
          {vision.markets.map(({ name }) => (
            <li key={name} className="rounded-full bg-sky px-3 py-1 text-[13px] font-medium text-navy">{name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function Mission({ mission }) {
  return (
    <div className={cn(CARD, 'flex flex-col gap-4 self-start p-6 sm:p-8')}>
      <h3 className={cn(H3, 'text-brand')}>{mission.label}</h3>
      <p className="font-display text-[19px] leading-snug font-bold text-navy">{mission.title}</p>
      <p className={TEXT}>{mission.text}</p>
      <ul className="flex flex-col gap-4 border-t border-border pt-5">
        {mission.highlights.map(({ title, text }) => (
          <li key={title} className="flex gap-3">
            <Check className="mt-1 size-4 shrink-0 text-brand" aria-hidden="true" />
            <div className="flex flex-col gap-0.5">
              <strong className="text-[15px] font-semibold text-ink">{title}</strong>
              <span className="text-sm leading-relaxed text-ink-muted">{text}</span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Leader({ leader, Icon }) {
  return (
    <li className="grid gap-x-12 gap-y-4 border-t border-border py-7 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <div className="flex gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-sky-deep text-brand" aria-hidden="true">
          <Icon className="size-5" />
        </span>
        <div className="flex flex-col gap-1">
          <h3 className={cn(H3, 'text-[19px]')}>{leader.name}</h3>
          <p className="text-[15px] text-ink">{leader.role}</p>
          <p className="text-sm font-semibold text-ink-muted">{leader.badge}</p>
        </div>
      </div>
      <div className="flex flex-col gap-4">
        <p className={TEXT}>{leader.bio}</p>
        <ul className="flex flex-wrap gap-2">
          {leader.specialties.map(name => (
            <li key={name} className="rounded-full border border-border px-3 py-1 text-[13px] text-ink">{name}</li>
          ))}
        </ul>
      </div>
    </li>
  );
}

// `content` is the About page copy for one language (data/company/about.js, or the CMS `about` page).
// The CMS page contract has no item ids: list items are keyed by their name/title/text, unique within each list.
export function CompanyStory({ content }) {
  const { purpose, vision, mission, values, team } = content;
  return (
    <>
      <Section id="purpose" title={purpose.title} text={purpose.intro}>
        <div className="grid gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,6fr)]">
          <Vision vision={vision} />
          <Mission mission={mission} />
        </div>
      </Section>
      <Section id="values" title={values.title} band>
        <PointColumns items={values.items} className="lg:grid-cols-4" />
      </Section>
      <Section id="team" title={team.title} text={team.intro}>
        <ul className="border-b border-border">
          {team.members.map((leader, i) => <Leader key={leader.name} leader={leader} Icon={LEADER_ICONS[i] ?? Award} />)}
        </ul>
      </Section>
      <CtaBand title={team.closingTitle} text={team.closingText}>
        <Link to="/contact" className={BUTTON}>
          {team.ctaLabel}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </CtaBand>
    </>
  );
}
