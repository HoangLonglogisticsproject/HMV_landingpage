import { useMutation } from '@tanstack/react-query';
import { readAnswer } from '@/features/trade-desk/submission';
import { sendInquiry } from '@/lib/inquiry';

/**
 * The one way a form sends an inquiry (Quick RFQ, HMV Trade Desk, the shipment forms): a mutation around the inquiry port,
 * inside a QueryProvider. `mutateAsync(inquiry)` resolves to the accepted answer and rejects with InquiryRefused, or with the
 * network's error when there is no answer; it settles even after the form has gone, so an accepted lead is always counted.
 * Validation, the idempotency key and analytics stay with the form.
 * @param {string} [url] the endpoint; the Trade Desk's when left out
 */
export const useInquiryMutation = url =>
  useMutation({ mutationFn: async inquiry => readAnswer(await sendInquiry(inquiry, url && { url })) });
