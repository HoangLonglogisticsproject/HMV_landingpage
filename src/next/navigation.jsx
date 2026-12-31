'use client';
// Navigation port `@/lib/navigation`, Next.js implementation (tsconfig.json `paths`). Shared components import the
// port, never this file (tsconfig.json `paths`; vitest.config.js resolves it to this file too).
// Survives cleanup: components write English key paths and `Link` localizes them to the page's locale.
import NextLink from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { delocalizePath, localeOf, localizePath, pageLocales, switchHref } from '@/i18n/routes';
import { LANGUAGE_SWITCH } from '@/lib/useLanguageHandoff';

export function Link({ to, ...props }) {
  const locale = localeOf(usePathname());
  if (!to.startsWith('/') || to.startsWith('//')) return <NextLink href={to} {...props} />;
  const cut = to.search(/[?#]/);
  const [path, rest] = cut < 0 ? [to, ''] : [to.slice(0, cut), to.slice(cut)];
  return <NextLink href={localizePath(path || '/', locale) + rest} {...props} />;
}

/** The current page as an English key path, for active-link checks. */
export const useRoutePath = () => delocalizePath(usePathname()).path;

export { useSearchParams } from 'next/navigation';

/**
 * Asks the server for the page again, keeping what the visitor typed. When the site was updated since the page was opened, Next.js loads a
 * whole new document instead: the forms hand their choices over to it as they do to another language.
 */
export function useRefresh() {
  const { refresh } = useRouter();
  return () => {
    window.dispatchEvent(new Event(LANGUAGE_SWITCH));
    refresh();
  };
}

/** Back to the previous page, or to the home page when there is none (the page was opened directly). */
export function useGoBack() {
  const router = useRouter();
  const home = localizePath('/', localeOf(usePathname()));
  return () => (window.history.length > 1 ? router.back() : router.push(home));
}

/**
 * Language links: real URLs (`hrefFor`); `select` keeps the query and #hash the server cannot see. `scoped`: the
 * page-scoped locales of this page (i18n/routes.js PAGE_LOCALES), offered on this page only.
 */
export function useLanguageSwitch() {
  const pathname = usePathname();
  return {
    lang: localeOf(pathname),
    scoped: pageLocales(delocalizePath(pathname).path),
    hrefFor: locale => switchHref(pathname, '', locale),
    select: locale => {
      window.dispatchEvent(new Event(LANGUAGE_SWITCH));
      window.location.assign(switchHref(window.location.pathname, window.location.search, locale) + window.location.hash);
    },
  };
}
