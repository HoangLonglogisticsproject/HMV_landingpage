// What a buyer agreed to, word for word: every wording of the two consent checkboxes the site has shown, by version, with the version
// of the privacy notice linked beside them (data/company/privacy.js PRIVACY_UPDATED) and the SHA-256 of its whole text, both languages
// (`JSON.stringify(privacyCopy)`): /privacy only ever shows the latest notice, so the hash is what identifies the text an inquiry was
// sent under (how to get that text back: docs/inbound/TRADE_DESK_DELIVERY.md, "Evidence of consent"). A form sends the version its own page was
// built with, so a page opened before a release still names the text it showed; the server writes that text into the record.
//
// Append only. A new wording, or a new privacy notice, is a new version (its day) and a new CONSENT_VERSION: an earlier entry is the
// evidence of the inquiries that name it and never changes. tests/unit/features/inquiries/consentText.test.js compares the current
// version with the forms and with the notice. No import: sheets-verify.js runs this in plain Node.

export const CONSENT_VERSION = '2027-01-01';

const VERSIONS = new Map([
  ['2026-12-25', {
    privacy: '2026-12-25',
    privacySha256: 'fb9577f4fe70b3af7a7b4a7fbb38fb87af55b400036e67bb83b9929b6bf3b041',
    // The notice says that the buyer's contact details are sent to HMV's private Telegram channel.
    contactInTelegram: true,
    // The consolidation page and HMV Global Commerce Network say "request", every other form "inquiry".
    inquiry: { en: 'HMV may process this inquiry and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    request: { en: 'HMV may process this request and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    messaging: { en: app => `HMV may contact me on ${app} about this inquiry.`, vi: app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.` },
  }],
  // The notice names what individuals give for a gift parcel, and buyers and suppliers for U.S. imports. The checkboxes read as before.
  ['2026-12-31', {
    privacy: '2026-12-31',
    privacySha256: '230293e7d0ba2c4c0489fb462c4b2943ec45853dda81d41f05a384e951b06612',
    contactInTelegram: true,
    inquiry: { en: 'HMV may process this inquiry and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    request: { en: 'HMV may process this request and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    messaging: { en: app => `HMV may contact me on ${app} about this inquiry.`, vi: app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.` },
  }],
  // The notice names requests for any country, questions about a parcel, utm_content, and what measurement would need before it starts.
  ['2027-01-01', {
    privacy: '2027-01-01',
    privacySha256: 'f4a69ad81310e6d7d415efae2c557b7f9233fa8be87cdb5ff44a8aeaaf2a1e42',
    contactInTelegram: true,
    inquiry: { en: 'HMV may process this inquiry and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    request: { en: 'HMV may process this request and reply to me.', vi: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.' },
    messaging: { en: app => `HMV may contact me on ${app} about this inquiry.`, vi: app => `Tôi đồng ý để HMV liên hệ qua ${app} về yêu cầu này.` },
  }],
]);
const REQUEST_FORMS = new Set(['vietnam-cambodia-consolidation', 'commerce-cargo-assessment']);

/** The version a request names, or '' when it names none the site has had: never an error, a lead is not lost for it. */
export const consentVersionOf = body => (VERSIONS.has(body?.consent?.version) ? body.consent.version : '');

/** Whether the notice of `version` said that contact details go to Telegram: never for an unknown or missing version. */
export const allowsContactInTelegram = version => VERSIONS.get(version)?.contactInTelegram === true;

/** The wording of `version` in the form's language: `{ privacyVersion, privacySha256, processingText, messagingText? }` (`app`: the chosen app's name). */
export function consentWording(version, { locale, service, app }) {
  const shown = VERSIONS.get(version);
  if (!shown) return {};
  const lang = locale === 'vi' ? 'vi' : 'en';
  return {
    privacyVersion: shown.privacy,
    privacySha256: shown.privacySha256,
    processingText: shown[REQUEST_FORMS.has(service) ? 'request' : 'inquiry'][lang],
    ...(app && { messagingText: shown.messaging[lang](app) }),
  };
}
