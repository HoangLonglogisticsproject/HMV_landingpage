// Next.js-only: the <html> document shared by the root layouts (app/(en), (vi), (zh), (ko)), which differ in `lang`.
// Mirrors index.html: global CSS in the same order as src/main.jsx, the same web fonts, the skip link from App.jsx.
import type { ReactNode } from 'react';
import { measurementIds } from '@/lib/measurementRules';
import type { PageLang } from '@/next/seo';
import { AnchorHistory } from './AnchorHistory';
import { Measurement } from './Measurement';
import '@/styles/index.css';
import '@/styles/hmv.css';

// Neither is set today, so no page asks for anything or loads a provider's script (docs/architecture/ANALYTICS.md).
const { ga, pixel } = measurementIds(process.env, process.env.NEXT_PUBLIC_HMV_GA_MEASUREMENT_ID, process.env.NEXT_PUBLIC_HMV_META_PIXEL_ID);

export function Document({ lang, children }: Readonly<{ lang: PageLang; children: ReactNode }>) {
  return (
    <html lang={lang}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Lora:ital,wght@1,700&family=Poppins:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <AnchorHistory />
        {children}
        {(ga || pixel) && <Measurement lang={lang} ga={ga} pixel={pixel} />}
      </body>
    </html>
  );
}
