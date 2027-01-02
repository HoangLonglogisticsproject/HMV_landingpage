// The words a link to this site may carry to Google or Meta (lib/measurementRules.js). A list, so nothing a mailing tool or a person puts
// in a link by mistake can reach them: any other source, medium or campaign is counted as `unlisted`, any other word is left out. HMV's own
// record of an inquiry keeps the link's words as they came. Before a new post or advert is shared, its words are added here
// (docs/architecture/ANALYTICS.md, "Links to share").
export const CAMPAIGN_TAGS = {
  utm_source: ['facebook', 'fb', 'instagram', 'ig', 'messenger', 'zalo', 'google', 'youtube', 'tiktok', 'linkedin', 'telegram', 'whatsapp', 'wechat', 'kakaotalk', 'line', 'bing', 'coccoc', 'chatgpt.com', 'newsletter', 'partner', 'internal'],
  utm_medium: ['social', 'organic_social', 'paid_social', 'paid', 'cpc', 'ppc', 'cpm', 'display', 'video', 'message', 'email', 'referral', 'organic', 'qr', 'test'],
  utm_campaign: ['tet_2027'],
  utm_content: ['me_va_con', 'nguoi_than_o_xa'],
};

/**
 * The choices a link opens one of the site's own forms with. The lists themselves are the forms'; a test holds these to them. An old link's
 * `?product=` is none: the form has read it before the address is cleaned.
 */
export const LINK_CHOICES = {
  /** The direction of a parcel, as seen from Vietnam. */
  way: ['out', 'in'],
  as: ['sender', 'family'],
  ask: ['advice', 'quote'],
  from: ['home', 'home_destination', 'home_family', 'home_hero', 'logistics', 'supply_chain', 'contact', 'menu', 'gifts', 'status'],
  service: ['logistics', 'cross-border', 'sourcing', 'fulfillment'],
  need: ['sea', 'air', 'transit', 'customs', 'unsure'],
  market: ['us', 'indonesia', 'singapore', 'malaysia', 'taiwan', 'korea', 'canada', 'cambodia', 'other'],
};
/** The steps of a form that are a #place of its page without being an element of it: Back and a reload need them (features/parcels/journey.js). */
export const STEP_PLACE = /^(service|confirm|done-\d{1,3})$/;
