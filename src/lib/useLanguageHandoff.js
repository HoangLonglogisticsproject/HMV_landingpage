'use client';
import { useEffect, useEffectEvent } from 'react';

/** Sent by the language menu just before it opens the same page in another language (next/navigation.jsx). */
export const LANGUAGE_SWITCH = 'hmv:language-switch';

/**
 * Carries a form's choices to the same page in the other language, which is another document. Written only when the visitor
 * uses the language menu, read once and removed on arrival: nothing is saved while they type, and nothing goes in the URL.
 * `state`: what to carry, never contact details. `restore(saved)` must check what it is given.
 */
export function useLanguageHandoff(key, state, restore) {
  const keep = useEffectEvent(() => {
    try {
      sessionStorage.setItem(key, JSON.stringify(state));
    } catch { /* No storage: the other page starts empty. */ }
  });
  const take = useEffectEvent(() => {
    try {
      const saved = sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (saved) restore(JSON.parse(saved));
    } catch { /* No storage, or not ours: start empty. */ }
  });
  useEffect(() => {
    take();
    window.addEventListener(LANGUAGE_SWITCH, keep);
    return () => window.removeEventListener(LANGUAGE_SWITCH, keep);
  }, []);
}
