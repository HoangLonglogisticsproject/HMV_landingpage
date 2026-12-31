import { createContext } from 'react';

/** What the request form does with a country chosen elsewhere on its page: a ref the form fills (GiftInquiry.jsx) and the cards call. */
export const ChosenDestination = createContext(/** @type {import('react').RefObject<((to: string) => void) | null> | null} */ (null));
