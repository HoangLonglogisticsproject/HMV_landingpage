// Gift parcels from Vietnam (/send-gifts-from-vietnam): what operations say of each lane, and until when the page speaks of Tết.
// THE ONE FILE TO EDIT to open or close a lane, or to end the campaign. Every other text of the page follows it, metadata
// included, and the page is rendered on each request, so a time written here takes effect by itself at that minute.
//
// A time is ISO with its offset ('2027-01-20T17:00:00+07:00'): it means the same instant on every device. One that cannot be
// read counts as passed, so a typing mistake closes an offer and never extends it.
//
// Three different things: the page being shown (PAGES in i18n/routes.js), a lane taking inquiries (`open` here), and HMV
// accepting a parcel, which only a person does, never the page.

/** The Tết wording as a whole. `on: false` ends it at once; the page then stays as the year-round gift service. */
export const SEASON = { on: true, endsAt: '2027-02-06T00:00:00+07:00' };

/**
 * `status`: 'pending' (operations have not confirmed the schedule: guide and draft only); 'open' (HMV takes inquiries: only with
 * `updatedBy` and `updatedAt`, else still pending); 'full' (no more room before Tết); 'closed' (not served). Anything else is closed.
 * `cutoff`: the last moment a parcel for Tết can be handed over, or null while operations have not given one (never shown then).
 * `yearRound`: whether operations also confirm the lane after the season; if not, it is pending again the minute Tết ends.
 * @type {Record<string, { status: string, cutoff: string | null, yearRound: boolean, updatedBy: string, updatedAt: string }>}
 */
export const LANES = {
  US: { status: 'pending', cutoff: null, yearRound: false, updatedBy: '', updatedAt: '' },
  AU: { status: 'pending', cutoff: null, yearRound: false, updatedBy: '', updatedAt: '' },
  CA: { status: 'pending', cutoff: null, yearRound: false, updatedBy: '', updatedAt: '' },
};
