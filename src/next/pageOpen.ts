import { PAGES } from '@/i18n/routes';
import { isSiteIndexable } from './indexability';

type Env = Record<string, string | undefined>;

/**
 * A review copy: a Vercel Preview or a local build. Never Vercel Production, whatever its indexing setting says, nor a build made
 * public with SITE_INDEXABLE=true. The trial forms, which send nothing, exist there only.
 */
export const isTrial = (env: Env = process.env) => env.VERCEL_ENV !== 'production' && !isSiteIndexable(env);

/**
 * Whether the page at English key path `path` may be shown on this deployment. A prepared page has its route but is not in
 * PAGES (i18n/routes.js) until HMV approves it: the public site answers 404 and links to it nowhere, while a review copy
 * shows it. Publishing it is adding its path to PAGES, which also puts it in the sitemap, the keyword map's test and the
 * E2E suites. It is also what an intake needs before it takes a customer's request (inquiry/intake.js).
 */
export const isPageOpen = (path: string, env: Env = process.env) => PAGES.includes(path) || isTrial(env);
