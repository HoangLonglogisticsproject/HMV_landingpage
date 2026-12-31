import { MARKET_IDS, importPath } from '@/data/agriImports';
import { isPageOpen } from './pageOpen';

/** The markets whose import page may be shown on this deployment (pageOpen.ts): their page, and their entry in the header's menu. */
export const openImports = () => MARKET_IDS.filter(id => isPageOpen(importPath(id)));
