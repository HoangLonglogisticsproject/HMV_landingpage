'use client';
import { useEffect, useEffectEvent } from 'react';

/** Sent just before the same page may open as another document: in another language, or again after the site was updated (next/navigation.jsx). */
export const LANGUAGE_SWITCH = 'hmv:language-switch';

/**
 * Carries a form's choices to the same page in the other language, or loaded again, which is another document. Written only at that
 * moment, read once and removed on arrival: nothing is saved while they type, and nothing goes in the URL.
 * `state`: what to carry; it never leaves this tab of the visitor's device. `restore(saved)` must check what it is given, and gives back no
 * consent: that is given to the words on the screen.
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
