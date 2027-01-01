import { MARKET_IDS, importPath } from '@/data/agriImports';
import { PARCELS_PATH } from '@/i18n/routes';
import { isPageOpen } from './pageOpen';

/** The markets whose import page may be shown on this deployment (pageOpen.ts): their page, and their entry in the header's menu. */
export const openImports = () => MARKET_IDS.filter(id => isPageOpen(importPath(id)));
/** What the header's menu may name on this deployment beside the published pages (components/layout/Navigation.jsx). */
export const openMenu = () => ({ imports: openImports(), parcels: isPageOpen(PARCELS_PATH) });
