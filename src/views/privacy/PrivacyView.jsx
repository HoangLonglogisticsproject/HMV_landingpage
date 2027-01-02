import { DetailLayout } from '@/components/layout/DetailLayout';
import { PRIVACY_UPDATED, privacyCopy } from '@/data/company/privacy';
import { parcelWords } from '@/data/logistics/parcels';
import { privacyMeta } from '../meta';

/** What a registration of a parcel adds to the notice, in the words of its form: a draft until HMV approves it. */
function ParcelNotice({ lang }) {
  const { order: { data }, done } = parcelWords(lang);
  return (
    <section>
      <h2>{data.page}</h2>
      <p><strong>{data.draft}</strong></p>
      {[...data.items, done.linkNote].map(item => <p key={item}>{item}</p>)}
    </section>
  );
}

// Privacy notice page body, shared by both builds. `parcels`: this deployment shows the two-way parcel page (next/pageOpen.ts).
export function PrivacyView({ lang, parcels = false }) {
  const t = privacyCopy[lang];
  return (
    <DetailLayout lang={lang} trail={[{ name: t.title, path: '/privacy' }]} {...privacyMeta(lang)} contactCta={false}>
      <section className="section-pad">
        <div className="content-width">
          <div className="privacy-notice">
            {t.sections.map(([heading, paragraphs]) => (
              <section key={heading}>
                <h2>{heading}</h2>
                {paragraphs.map(p => <p key={p}>{p}</p>)}
              </section>
            ))}
            {parcels && <ParcelNotice lang={lang} />}
            <p className="privacy-updated">
              {t.updated}: <time dateTime={PRIVACY_UPDATED}>{PRIVACY_UPDATED}</time>
            </p>
          </div>
        </div>
      </section>
    </DetailLayout>
  );
}
