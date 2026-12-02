import { contactChannels } from '@/lib/inquiry';
import { commercialEmail } from '@/features/trade-desk/channels';

// The email draft a buyer may open after a failed send. Its recipient is the dedicated commercial mailbox the owner configured
// (NEXT_PUBLIC_HMV_SALES_EMAIL) and nothing else: there is no default, and the management contact is never a fallback. Without a
// valid one there is no draft to offer (`hasEmailDraft()` is false and `createInquiryMailto` returns null), so no caller can
// navigate to a mailto: with a missing or unapproved mailbox. Opening a draft is not an accepted inquiry.

/** Whether an approved commercial mailbox is configured, i.e. whether the failure screens may offer an email draft. */
export const hasEmailDraft = () => commercialEmail(contactChannels.email) !== '';

/**
 * The mailto: URL of the draft, or null when no commercial mailbox is configured.
 * `requirements`: optional [label, value] pairs from a form; blank values are left out.
 */
export function createInquiryMailto(data) {
  const recipient = commercialEmail(contactChannels.email);
  if (!recipient) return null;
  const subject = `Trade inquiry — ${data.product || 'Agricultural supply chain'}`;
  const requirements = (data.requirements ?? []).filter(([, v]) => String(v ?? '').trim()).map(([k, v]) => `${k}: ${String(v).trim()}`);
  const body = [
    ...(data.name ? [`Name: ${data.name}`] : []),
    `Company: ${data.company}`,
    `Business email: ${data.email}`,
    `Product: ${data.product}`,
    ...(data.destination ? [`Destination: ${data.destination}`] : []),
    ...(data.volume ? [`Estimated volume: ${data.volume}`] : []),
    ...(data.port ? [`Destination port: ${data.port}`] : []),
    ...requirements,
    ...(data.incoterm ? [`Incoterm: ${data.incoterm}`] : []),
    '',
    data.message,
  ].join('\n');
  return `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
