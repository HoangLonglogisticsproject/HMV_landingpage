import { useSyncExternalStore } from 'react';
import { OTHER, isDestination } from '@/data/logistics/destinations';

// The last word of this tab on a parcel: the country at the other end and the direction. Every way into the forms goes on with them, after a reload,
// in the other language and on the way back. A country the homepage only suggests is never written here, so nothing takes it for a choice.
const listeners = new Set();
const subscribe = changed => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};

/** One such word, '' until there is one and in the server's page; `isKnown`: what it may be, because the tab's storage is open to its visitor. */
function kept(key, isKnown) {
  // The word in a browser that refuses storage: until the next full page load.
  let held = '';
  const read = () => {
    try {
      const said = sessionStorage.getItem(key) ?? held;
      return isKnown(said) ? said : '';
    } catch {
      return held;
    }
  };
  const keep = said => {
    try {
      sessionStorage.setItem(key, said);
    } catch {
      held = said;
    }
    for (const changed of listeners) changed();
  };
  const useKept = () => useSyncExternalStore(subscribe, read, () => '');
  return { useKept, read, keep };
}

export const { useKept: useChosenCountry, read: keptCountry, keep: keepCountry } = kept('hmv_chosen_country', code => code === OTHER || isDestination(code));
/** `out`, from Vietnam, or `in`, to it. */
export const { useKept: useChosenWay, read: keptWay, keep: keepWay } = kept('hmv_chosen_way', way => way === 'out' || way === 'in');
