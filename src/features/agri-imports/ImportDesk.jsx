'use client';
import { useEffect, useEffectEvent, useMemo, useReducer } from 'react';
import { importCopy } from '@/data/agriImports';
import { track } from '@/lib/analytics';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { ImportDialog } from './ImportDialog';
import { DeskContext } from './deskContext';
import { CLOSED, carried, importState, restored } from './state';

const HANDOFF = 'hmv_agri_import';

/** The address that opens the supplier's own first step: the Contact page and an e-mail to a supplier lead straight to it. */
const SUPPLIER_HASH = '#supplier';

/**
 * The products of one market and their dialog. The page stays server-rendered: its buttons (ImportButton) and its product list
 * (ImportProducts) open the dialog from anywhere inside. `trial`: a review copy, where the intake is simulated on this device; `intake`: HMV
 * takes inquiries here; `photos`: the ids of the photographs this build has.
 */
export function ImportDesk({ lang, market, trial, intake, photos, children }) {
  const c = useMemo(() => importCopy(lang, market), [lang, market]);
  const [state, dispatch] = useReducer(importState, { ...CLOSED, market });

  // The open dialog is one step of the browser's history, so Back closes it and stays on the page; every way of closing goes
  // through that same step.
  const { open } = state;
  const opens = Boolean(trial || intake);
  const desk = useMemo(() => ({
    c,
    photos,
    opens,
    openWith: action => {
      if (!open) window.history.pushState(null, '');
      track('import_open', { market, product: action.use?.toLowerCase(), role: action.role ?? 'buyer', locale: lang });
      dispatch(action);
    },
  }), [c, photos, opens, open, market, lang]);
  const onBack = useEffectEvent(() => {
    if (open) dispatch({ type: 'close' });
  });
  useEffect(() => {
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  useLanguageHandoff(HANDOFF, carried(state), saved => {
    const next = restored(saved, market);
    if (next.open) window.history.pushState(null, '');
    dispatch({ type: 'restore', state: next });
  });

  // The address then loses its mark: closing the dialog, or loading the page again, stays on the page.
  const arrive = useEffectEvent(() => {
    if (window.location.hash !== SUPPLIER_HASH) return;
    window.history.replaceState(null, '', window.location.pathname + window.location.search);
    desk.openWith({ type: 'partner', role: 'supplier' });
  });
  useEffect(() => arrive(), []);

  return (
    <DeskContext.Provider value={desk}>
      {children}
      <ImportDialog lang={lang} c={c} state={state} dispatch={dispatch} trial={trial} intake={intake} photos={photos} onClose={() => window.history.back()} />
    </DeskContext.Provider>
  );
}
