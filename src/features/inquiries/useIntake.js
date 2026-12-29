import { useRef, useState } from 'react';
import { InquiryRefused, withKey } from '@/features/trade-desk/submission';
import { useInquiryMutation } from './useInquiryMutation';

/**
 * Sends a form's request to `url`, inside a QueryProvider: the same content keeps its idempotency key, so trying again after a
 * lost answer finds the stored request. `result`: `{ reference, test }` once accepted, or `{ failure, fields }`, where `failure` is
 * `invalid`, `unavailable`, `unconfirmed` (it may be stored: also when no answer came) or `failed`; `maybeStored` says that an earlier
 * attempt may already be with HMV, whatever this one's answer.
 */
export function useIntake(url) {
  const inquiry = useInquiryMutation(url);
  const last = useRef(null);
  const [maybeStored, setMaybeStored] = useState(false);
  const [result, setResult] = useState(null);
  const send = async draft => {
    const { inquiry: request, fingerprint } = withKey(draft, last.current);
    last.current = { fingerprint, key: request.idempotencyKey };
    setResult(null);
    try {
      const accepted = await inquiry.mutateAsync(request);
      setMaybeStored(false);
      setResult(accepted);
      return accepted;
    } catch (error) {
      if (error.reason === 'conflict') last.current = null;
      const failure = error instanceof InquiryRefused ? error.reason : 'unconfirmed';
      if (failure === 'unconfirmed') setMaybeStored(true);
      setResult({ failure: failure === 'conflict' ? 'failed' : failure, fields: error.fields ?? [] });
      return null;
    }
  };
  return { send, sending: inquiry.isPending, result, maybeStored, clear: () => setResult(null) };
}
