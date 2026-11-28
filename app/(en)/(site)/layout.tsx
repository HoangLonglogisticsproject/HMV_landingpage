import type { ReactNode } from 'react';
import { SiteShell } from '@/components/layout/SiteShell';

// Site chrome for the pages. The 404 (app/global-not-found.tsx) has none.
export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <SiteShell lang="en">{children}</SiteShell>;
}
