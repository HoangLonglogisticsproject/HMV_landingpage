import { ArrowRight, ShieldCheck } from 'lucide-react';
import { ScopeColumns, Section, Steps } from '@/components/common/PageParts';
import { CARD, H3, TEXT, TEXT_LINK } from '@/components/common/pageClasses';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RouteAssessmentForm } from '@/features/route-assessment/RouteAssessmentForm';
import { PageCta } from '@/features/trade-desk/PageCta';
import { Link } from '@/lib/navigation';
import { cn } from '@/lib/utils';
import { Audience, BrandHero, Problems, Reasons } from './BrandParts';
import { brandCopy } from './brandCopy';

/** Who holds which role: the partner's sellers and data, HMV's coordination, the participating companies' facilities. */
function Roles({ roles }) {
  return (
    <Section id="roles" title={roles.title} text={roles.text} band>
      <div className="grid gap-5 lg:grid-cols-3">
        {roles.columns.map(({ title, items }, i) => (
          <div key={title} className={cn(CARD, 'flex flex-col gap-4 p-6', i === 1 && 'border-(--tone) bg-(--tone-wash)')}>
            <h3 className={H3}>{title}</h3>
            <ul className="flex flex-col divide-y divide-border">
              {items.map(text => <li key={text} className="py-2.5 text-[15px] leading-snug text-ink first:pt-0 last:pb-0">{text}</li>)}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}

// /ecosystem/commerce-network: HMV Global Commerce Network, in development: a B2B cargo and fulfillment network whose only customers
// are the companies that serve online sellers. Who it is for and who holds which role (sellers and their data stay the
// partner's), the planned scope, then its own intake (POST /api/commerce-cargo): aggregated volumes and choices only, never
// the general logistics form, which takes free text. No Service structured data while nothing is offered.
export function CommerceNetworkView({ lang }) {
  const { brand, labels } = brandCopy(lang, 'commerce-network');
  const { form, partnerContact } = brand;
  return (
    <div data-brand={brand.id}>
      <BrandHero lang={lang} brand={brand}>
        <div className="flex max-w-[600px] flex-col gap-2 rounded-xl border border-amber-300 bg-white/80 p-4">
          <StatusBadge>{labels.proposed}</StatusBadge>
          <p className="text-sm leading-relaxed text-ink">{brand.note}</p>
        </div>
        <PageCta cta={brand.cta} source="commerce_network_hero" />
      </BrandHero>

      <Audience audience={brand.audience} />
      <Roles roles={brand.roles} />
      <Problems problems={brand.problems} />

      <Section id="scope" title={brand.scope.title} text={brand.note} className="pt-0 lg:pt-0">
        <ScopeColumns items={brand.scope.items} labels={labels} />
      </Section>

      <Section id="process" title={brand.process.title} band>
        <Steps steps={brand.process.steps} />
      </Section>

      <Reasons why={brand.why} />

      <Section id="request" title={form.title} text={form.lead} band className="pb-16 lg:pb-20">
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,8fr)_minmax(0,4fr)] lg:gap-12">
          <RouteAssessmentForm lang={lang} copy={form} source="commerce_cargo" kind="cargo" />
          <aside className="flex flex-col gap-6 lg:pt-2">
            <p className={cn(TEXT, 'flex gap-3')}>
              <ShieldCheck className="mt-1 size-5 shrink-0 text-(--tone-ink)" aria-hidden="true" />
              {brand.roles.text}
            </p>
            <p className={cn(TEXT, 'flex flex-col gap-2 border-t border-border pt-6')}>
              {partnerContact.text}
              <Link to={partnerContact.link.to} className={TEXT_LINK}>
                {partnerContact.link.label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </p>
          </aside>
        </div>
      </Section>
    </div>
  );
}
