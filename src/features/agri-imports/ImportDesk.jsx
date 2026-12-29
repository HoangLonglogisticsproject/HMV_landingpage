'use client';
import { useEffect, useEffectEvent, useMemo, useReducer } from 'react';
import { importCopy } from '@/data/agriImports';
import { rememberVisit } from '@/features/trade-desk/visit';
import { useLanguageHandoff } from '@/lib/useLanguageHandoff';
import { ImportDialog } from './ImportDialog';
import { DeskContext } from './deskContext';
import { CLOSED, carried, importState, restored } from './state';

const HANDOFF = 'hmv_agri_import';

/**
 * The products of one market and their dialog. The page stays server-rendered: its buttons (ImportButton) and its product list
 * (ImportProducts) open the dialog from anywhere inside. `trial`: a review copy, where the intake is simulated on this device.
 */
export function ImportDesk({ lang, market, trial, children }) {
  const c = useMemo(() => importCopy(lang, market), [lang, market]);
  const [state, dispatch] = useReducer(importState, { ...CLOSED, market });

  // The open dialog is one step of the browser's history, so Back closes it and stays on the page; every way of closing goes
  // through that same step.
  const { open } = state;
  const desk = useMemo(() => ({
    c,
    openWith: action => {
      if (!open) window.history.pushState(null, '');
      dispatch(action);
    },
  }), [c, open]);
  const onBack = useEffectEvent(() => {
    if (open) dispatch({ type: 'close' });
  });
  useEffect(() => {
    rememberVisit();
    window.addEventListener('popstate', onBack);
    return () => window.removeEventListener('popstate', onBack);
  }, []);

  useLanguageHandoff(HANDOFF, carried(state), saved => {
    const next = restored(saved, market);
    if (next.open) window.history.pushState(null, '');
    dispatch({ type: 'restore', state: next });
  });

  return (
    <DeskContext.Provider value={desk}>
      {children}
      <ImportDialog lang={lang} c={c} state={state} dispatch={dispatch} trial={trial} onClose={() => window.history.back()} />
    </DeskContext.Provider>
  );
}
