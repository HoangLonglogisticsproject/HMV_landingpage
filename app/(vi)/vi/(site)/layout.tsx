import type { ReactNode } from 'react';
import { SiteShell } from '@/components/layout/SiteShell';
import { openImports } from '@/next/openImports';

// Site chrome for the pages. The 404 (app/global-not-found.tsx) has none.
export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <SiteShell lang="vi" imports={openImports()}>{children}</SiteShell>;
}
