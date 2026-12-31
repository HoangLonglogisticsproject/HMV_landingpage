import { useRef, useState } from 'react';
import { InquiryRefused, withKey } from '@/features/trade-desk/submission';
import { useInquiryMutation } from './useInquiryMutation';

// An attempt whose result is not known, remembered for this tab only and as the endpoint's address: never what was typed. After a reload the
// form draws a new key, so what is sent then may be a second record, and the visitor is told.
const UNKNOWN = 'hmv_unconfirmed';
const isUnknown = url => {
  try {
    return sessionStorage.getItem(UNKNOWN) === url;
  } catch {
    return false;
  }
};
const setUnknown = (url, unknown) => {
  try {
    if (unknown) sessionStorage.setItem(UNKNOWN, url);
    else if (isUnknown(url)) sessionStorage.removeItem(UNKNOWN);
  } catch { /* No storage: known until the page is left. */ }
};

/** The state of a form for the page and its tests: 'on', HMV takes requests; 'trial', a review copy; 'off'. */
export function formMode(intake, trial) {
  if (intake) return 'on';
  return trial ? 'trial' : 'off';
}

/**
 * Sends a form's request to `url`, inside a QueryProvider: the same content keeps its idempotency key, so trying again after a
 * lost answer finds the stored request. `result`: `{ reference, test }` once accepted, or `{ failure, fields }`, where `failure` is
 * `invalid`, `unavailable`, `unconfirmed` (it may be stored: also when no answer came) or `failed`; `maybeStored` says that an earlier
 * attempt, one made before a reload included, may already be with HMV, whatever this one's answer.
 */
export function useIntake(url) {
  const inquiry = useInquiryMutation(url);
  const last = useRef(null);
  const [maybeStored, setMaybeStored] = useState(() => isUnknown(url));
  const [result, setResult] = useState(null);
  const send = async draft => {
    const { inquiry: request, fingerprint } = withKey(draft, last.current);
    last.current = { fingerprint, key: request.idempotencyKey };
    setResult(null);
    try {
      const accepted = await inquiry.mutateAsync(request);
      setMaybeStored(false);
      setUnknown(url, false);
      setResult(accepted);
      return accepted;
    } catch (error) {
      if (error.reason === 'conflict') last.current = null;
      const failure = error instanceof InquiryRefused ? error.reason : 'unconfirmed';
      if (failure === 'unconfirmed') {
        setMaybeStored(true);
        setUnknown(url, true);
      }
      setResult({ failure: failure === 'conflict' ? 'failed' : failure, fields: error.fields ?? [] });
      return null;
    }
  };
  return { send, sending: inquiry.isPending, result, maybeStored, clear: () => setResult(null) };
}
