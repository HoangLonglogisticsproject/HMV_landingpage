import { PAGES } from '@/i18n/routes';
import { isSiteIndexable } from './indexability';

/**
 * Whether the page at English key path `path` may be shown on this deployment. A prepared page has its route but is not in
 * PAGES (i18n/routes.js) until HMV approves it: the public production site answers 404 and links to it nowhere, while a
 * preview or a local build, which is never indexed, shows it for review. Publishing it is adding its path to PAGES, which
 * also puts it in the sitemap, the keyword map's test and the E2E suites.
 */
export const isPageOpen = (path: string, env: Record<string, string | undefined> = process.env) => PAGES.includes(path) || !isSiteIndexable(env);

/** A review copy: the trial forms, which send nothing, exist there only, never on the public site. */
export const isTrial = (env: Record<string, string | undefined> = process.env) => !isSiteIndexable(env);
