import { CtaBand, PageHero } from '@/components/common/PageParts';
import { ecosystem } from '@/data/ecosystem/ecosystem';
import { IntentCtas } from '@/features/trade-desk/PageCta';

// Inner-page frame: the hero with its breadcrumb trail (`trail`) and its panel (`aside`, PageHero), the page's content, then
// the closing call to action, one per business need. Head tags come from the route's metadata (src/next/seo.ts).
export function DetailLayout({ lang, trail, title, description, aside, contactCta = true, children }) {
  const { labels, intents } = ecosystem(lang);
  return (
    <>
      <PageHero lang={lang} trail={trail} title={title} lead={description} aside={aside} />
      {children}
      {contactCta && (
        <CtaBand title={labels.deskTitle} text={labels.deskText}>
          <IntentCtas intents={intents} source="page" />
        </CtaBand>
      )}
    </>
  );
}
