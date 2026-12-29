import { ROLES, STATUSES, productOf } from './contract';

// What the visitor has chosen, and the step the dialog shows: `choose` a product, its `detail`, the `form`, then `sent` with HMV's answer. A pure reducer.
export const CLOSED = { open: false, step: 'detail', direct: false, market: '', product: '', use: '', role: 'buyer', status: '', draft: {}, sent: null };

/** The answers that belong to one choice only: another role, product or application starts again, so a buyer's never becomes a supplier's. */
const FRESH = { status: '', draft: {}, sent: null };

export function importState(state, action) {
  switch (action.type) {
    // From a product card: `direct`, there is no earlier step.
    case 'product':
      return { ...state, ...FRESH, open: true, step: 'detail', direct: !action.keepRole, product: action.product, use: action.use, role: action.keepRole ? state.role : 'buyer' };
    case 'partner':
      return { ...state, ...FRESH, open: true, step: 'choose', direct: false, product: '', use: '', role: action.role };
    case 'use':
      return state.use === action.use ? state : { ...state, ...FRESH, use: action.use };
    case 'role':
      return state.role === action.role ? state : { ...state, ...FRESH, role: action.role };
    case 'status':
      return state.status === action.status ? state : { ...state, status: action.status, draft: {} };
    case 'draft':
      return { ...state, draft: { ...state.draft, ...action.patch } };
    case 'form':
      return { ...state, step: 'form' };
    // Accepted: what was typed is gone, so nothing invites the visitor to send it twice.
    case 'sent':
      return { ...state, step: 'sent', draft: {}, sent: action.answer };
    case 'back':
      return { ...state, step: state.step === 'form' ? 'detail' : 'choose' };
    // What was typed goes with the dialog; the choices stay for the language menu.
    case 'close':
      return { ...state, open: false, draft: {}, sent: null };
    case 'restore':
      return action.state;
    default:
      return state;
  }
}

/** What the language menu carries: the choices, never what was typed about the company. */
export const carried = ({ open, step, direct, use, role, status }) => ({ open, step: step === 'choose' ? step : 'detail', direct, use, role, status });

/** The carried choices as this page offers them, whatever the storage held. */
export function restored(saved, market) {
  const product = productOf(market, saved?.use);
  const role = ROLES.includes(saved?.role) ? saved.role : 'buyer';
  if (!product) return { ...CLOSED, market, role, open: saved?.open === true && saved?.step === 'choose', step: 'choose' };
  return { ...CLOSED, market, open: saved.open === true, step: saved.step === 'choose' ? 'choose' : 'detail', direct: saved.direct === true, product, use: saved.use, role, status: STATUSES.includes(saved.status) ? saved.status : '' };
}
