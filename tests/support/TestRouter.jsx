// Test helper: the App Router contexts Next.js provides in the browser, so shared client components that call `usePathname`,
// `useSearchParams` or `useRouter` (through the port `@/lib/navigation`) render in a unit test as they do in the app, at the
// given URL. Not a mock of the router's behaviour: `back`, `push`... do nothing and say so by returning nothing.
import { useMemo } from 'react';
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime';
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';

const noop = () => undefined;
const router = { back: noop, forward: noop, push: noop, replace: noop, refresh: noop, prefetch: noop };

/** @param {{ path?: string, children?: import('react').ReactNode }} props `path`: the page URL, with its query when it has one. */
export function TestRouter({ path = '/', children }) {
  const [pathname, search = ''] = path.split('?');
  const params = useMemo(() => new URLSearchParams(search), [search]);
  return (
    <AppRouterContext.Provider value={router}>
      <PathnameContext.Provider value={pathname}>
        <SearchParamsContext.Provider value={params}>{children}</SearchParamsContext.Provider>
      </PathnameContext.Provider>
    </AppRouterContext.Provider>
  );
}
