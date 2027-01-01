import { useSyncExternalStore } from 'react';
import { OTHER, isDestination } from '@/data/logistics/destinations';

// The country the visitor chose themselves, for this tab of theirs: the homepage shows it again when they come back to it or change its
// language. A country the page only suggests is never written here, so nothing takes it for their choice.
const KEY = 'hmv_chosen_country';
const listeners = new Set();
/** The choice in a browser that refuses storage: until the next full page load. */
let held = '';

function read() {
  try {
    const code = sessionStorage.getItem(KEY) ?? held;
    return code === OTHER || isDestination(code) ? code : '';
  } catch {
    return held;
  }
}
const subscribe = changed => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};

/** Their choice, or '' until there is one, as in the server's page. */
export const useChosenCountry = () => useSyncExternalStore(subscribe, read, () => '');

/** The same once, outside a component. */
export const keptCountry = read;

export function keepCountry(code) {
  try {
    sessionStorage.setItem(KEY, code);
  } catch {
    held = code;
  }
  for (const changed of listeners) changed();
}
