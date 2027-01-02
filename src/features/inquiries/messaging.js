// The channel a buyer prefers to be contacted on: optional, one at most, in every inquiry form. The channels, their rules and the
// part of a request they make, shared by the forms and the server (trade-desk/validation.js checkContact). Email is the
// business email the inquiry already has, never asked or stored twice; a messaging app needs the buyer's number or ID on it
// and their consent to be contacted there. HMV's team writes to the buyer by hand: nothing is sent from here.
//
// Relative import only: next/inquiry/sheets.js reads the channel names, also in plain Node (scripts/check-inquiry-sheet.mjs).
import { hasOwn, own } from '../../lib/own.js';
import { CONSENT_VERSION, consentWording } from './consentText.js';

/** `account`: what identifies the buyer there: a phone number, or an ID the app has besides one. Email needs neither. */
export const CHANNELS = {
  whatsapp: { name: 'WhatsApp', account: 'phone' },
  wechat: { name: 'WeChat', account: 'id' },
  zalo: { name: 'Zalo', account: 'phone' },
  telegram: { name: 'Telegram', account: 'id' },
  line: { name: 'LINE', account: 'id' },
  kakaotalk: { name: 'KakaoTalk', account: 'id' },
  email: { name: 'Email' },
};
/** The way a customer asked to be reached, as HMV's records name it: one of the channels, or a call, which the forms of parcels also offer. */
export const channelName = preference => (preference === 'phone' ? 'Phone call' : own(CHANNELS, preference)?.name ?? '');
export const MESSAGING_LIMIT = 64;
/** The fields' names in the request and in a 400, in screen order. */
export const MESSAGING_FIELDS = ['contact.preference', 'contact.messaging', 'consent.messaging'];
/** What a form holds: no preference until the buyer chooses one. */
export const NO_MESSAGING = { preference: '', messaging: '', consent: false };

const isPhone = value => /^\+?[\d\s().-]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''));
// An ID or a username, with or without its @: no spaces and no links, so a sentence or an email address is never one.
const isId = value => /^@?[A-Za-z0-9_.-]{3,40}$/.test(value);
const isAccount = (kind, value) => value.length <= MESSAGING_LIMIT && (isPhone(value) || (kind === 'id' && isId(value)));

/** Whether the channel is a messaging app, which needs an account and a consent of its own. */
export const isApp = preference => Boolean(own(CHANNELS, preference)?.account);

/**
 * The preference of a request, from values of any type: `{ value, errors }`. `value` is `{}` without a preference, so an inquiry
 * that names none is exactly the one it was before the field existed (its record, its fingerprint, a retry across versions).
 */
export function checkMessaging(contact, consent) {
  const { preference, messaging } = contact ?? {};
  const absent = value => value === undefined || value === null || value === '';
  if (!absent(preference) && !hasOwn(CHANNELS, preference)) return { value: {}, errors: ['contact.preference'] };
  // An account without an app to use it on (none chosen, or email) is an error: never stored, never dropped in silence.
  if (!isApp(preference)) return { value: absent(preference) ? {} : { preference }, errors: absent(messaging) ? [] : ['contact.messaging'] };
  const account = typeof messaging === 'string' ? messaging.trim() : '';
  const errors = [];
  if (!isAccount(CHANNELS[preference].account, account)) errors.push('contact.messaging');
  if (consent?.messaging !== true) errors.push('consent.messaging');
  return { value: { preference, messaging: account }, errors };
}

/** The contact and the consents of a request: the form's own, the version of the words shown, and the preference when there is one. */
export function withMessaging(contact, consent, { preference, messaging, consent: agreed } = NO_MESSAGING) {
  if (!preference) return { contact, consent: { contact: consent === true, version: CONSENT_VERSION } };
  const app = isApp(preference);
  return {
    contact: { ...contact, preference, ...(app && { messaging }) },
    consent: { contact: consent === true, version: CONSENT_VERSION, ...(app && { messaging: agreed === true }) },
  };
}

/** The errors still true of what the form holds now: a field the buyer has corrected loses its message at once. */
export function remainingErrors(errors, held) {
  const request = withMessaging({}, true, held);
  const wrong = checkMessaging(request.contact, request.consent).errors;
  return errors.filter(field => !MESSAGING_FIELDS.includes(field) || wrong.includes(field));
}

/**
 * Another channel: the consent named the previous one, so it is asked again. A phone number moves between the apps that use one,
 * and starts as the number the form already has (`phone`); an ID belongs to one app.
 */
export function chooseChannel(held, preference, phone = '') {
  const account = own(CHANNELS, preference)?.account;
  const number = [held.messaging, phone].find(value => isPhone(value.trim())) ?? '';
  return { preference, messaging: account === 'phone' ? number : '', consent: false };
}

/** For an email draft: "WhatsApp: +84 …", or '' without a preference. */
export const messagingLine = ({ preference, messaging }) => [own(CHANNELS, preference)?.name, messaging.trim()].filter(Boolean).join(': ');

/**
 * The two consents of a record, each from its own checkbox, never one from the other: `inquiryProcessing` (every inquiry: HMV may
 * process it and reply) and `messagingContact` (HMV may write on the messaging app the buyer chose). Without an app, email
 * included, nobody was asked the second: `Not provided`. The sheet, its Raw Payload and the notification all show these values.
 *
 * The times are the server's when it received the inquiry with its boxes ticked (`...ReceivedAt`), not the moment the buyer ticked
 * them: the forms do not record that, and the record says so (`checkboxTickedAt`). Then the words of the version the form names,
 * with that version and the privacy notice's (`shown`: consentText.js).
 * `version` is `Not recorded` for a page older than the versions.
 */
export function consentRecord(contact, receivedAt, { version, locale, service } = {}) {
  const app = isApp(contact.preference) ? CHANNELS[contact.preference].name : '';
  return {
    inquiryProcessing: 'Yes',
    messagingContact: app ? 'Yes' : 'Not provided',
    processingReceivedAt: receivedAt,
    ...(app && { messagingReceivedAt: receivedAt }),
    checkboxTickedAt: 'Not recorded',
    version: version || 'Not recorded',
    ...consentWording(version, { locale, service, app }),
  };
}
