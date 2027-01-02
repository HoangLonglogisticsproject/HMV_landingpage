'use client';
import { useEffect } from 'react';
import { RECORD_GIVEN, isRecord } from '@/lib/measurementRules';

/**
 * The link to somebody's registration, put into the address of a page that is open: taken out of it before any other script hears of it, and told
 * to the page. This component listens before the page and before every provider of measurement, and the window calls its listeners in that order;
 * what they have put around `history` is passed by.
 */
function takeOut() {
  const { hash, pathname, search } = location;
  if (!isRecord(hash)) return;
  History.prototype.replaceState.call(history, history.state, '', pathname + search);
  window.dispatchEvent(new CustomEvent(RECORD_GIVEN, { detail: hash.slice(1) }));
}

/**
 * A press on a plain `href="#place"` link makes a history entry the browser owns and the router ignores: opened again with Back from another
 * page, the address changes and the page does not. This gives such an entry to the router as it is made.
 */
export function AnchorHistory() {
  useEffect(() => {
    const adopt = (event: PopStateEvent) => {
      takeOut();
      if (!event.state) history.replaceState(null, '', location.href);
    };
    // The event after it still names the address as it was put.
    const moved = (event: HashChangeEvent) => {
      takeOut();
      if (isRecord(new URL(event.newURL).hash)) event.stopImmediatePropagation();
    };
    window.addEventListener('popstate', adopt);
    window.addEventListener('hashchange', moved);
    return () => {
      window.removeEventListener('popstate', adopt);
      window.removeEventListener('hashchange', moved);
    };
  }, []);
  return null;
}
