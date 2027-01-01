'use client';
import { useEffect } from 'react';

/**
 * A press on a plain `href="#place"` link makes a history entry the browser owns and the router ignores: opened again with Back from another
 * page, the address changes and the page does not. This gives such an entry to the router as it is made.
 */
export function AnchorHistory() {
  useEffect(() => {
    const adopt = (event: PopStateEvent) => {
      if (!event.state) history.replaceState(null, '', location.href);
    };
    window.addEventListener('popstate', adopt);
    return () => window.removeEventListener('popstate', adopt);
  }, []);
  return null;
}
