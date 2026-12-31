'use client';
import { useRef } from 'react';
import { ChosenDestination } from './chosenDestination';

/** Around the request form and the cards that choose its country (ExpressDestinations.jsx). */
export function DestinationChoice({ children }) {
  const choose = useRef(/** @type {((to: string) => void) | null} */ (null));
  return <ChosenDestination value={choose}>{children}</ChosenDestination>;
}
