import { Navigation } from '@/components/layout/Navigation';
import { Footer } from '@/components/layout/Footer';
import { TradeDeskLauncher } from '@/components/layout/TradeDeskLauncher';
import { TradeDeskHost } from '@/features/trade-desk/TradeDeskHost';
import { VisitRecorder } from '@/features/trade-desk/VisitRecorder';

// Site chrome around page content: navigation, <main>, footer, the HMV Trade Desk's launcher and its host (the desk loads
// when a call to action first opens it). `desk={false}`: a page whose visitors the desk cannot serve (it takes HMV's export
// catalogue, and files anything else under HMV Global Sourcing), so they are not offered it; where
// the visit came from is recorded all the same. `imports`, `parcels`: Navigation's.
/** @param {{ lang: 'en' | 'vi', className?: string, desk?: boolean, imports?: string[], parcels?: boolean, children: import('react').ReactNode }} props */
export function SiteShell({ lang, className, desk = true, imports, parcels, children }) {
  return (
    <>
      <Navigation lang={lang} imports={imports} parcels={parcels} />
      <main id="main-content" className={className}>
        {children}
      </main>
      <Footer lang={lang} />
      {desk && <TradeDeskLauncher lang={lang} />}
      {desk ? <TradeDeskHost lang={lang} /> : <VisitRecorder />}
    </>
  );
}
