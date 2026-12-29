// Gift parcels from Vietnam (/send-gifts-from-vietnam): which lanes take parcels, and until when the page speaks of Tết.
// THE ONE FILE TO EDIT to open or close a lane, or to end the campaign. Every other text of the page follows it, metadata
// included, and the page is rendered on each request, so a time written here takes effect by itself at that minute.
//
// A time is ISO with its offset ('2027-01-20T17:00:00+07:00'): it means the same instant on every device. One that cannot be
// read counts as passed, so a typing mistake closes an offer and never extends it.
//
// None of the lanes has been confirmed by HMV's operations yet (`confirmed: false`, no cut-off): the page says so and shows no
// deadline. Before publishing, operations fill in each lane, with who confirmed it and when.

/** The Tết wording as a whole. `on: false` ends it at once; the page then stays as the year-round gift service. */
export const SEASON = { on: true, endsAt: '2027-02-06T00:00:00+07:00' };

/**
 * `status`: 'open'; 'full' (no more room before Tết: the lane offers its next departure instead); 'closed' (not served now).
 * `cutoff`: the last moment a parcel for Tết can be accepted, or null while operations have not given one (never shown then).
 * @type {Record<string, { status: string, cutoff: string | null, confirmed: boolean, updatedBy: string, updatedAt: string }>}
 */
export const LANES = {
  US: { status: 'open', cutoff: null, confirmed: false, updatedBy: '', updatedAt: '' },
  AU: { status: 'open', cutoff: null, confirmed: false, updatedBy: '', updatedAt: '' },
  CA: { status: 'open', cutoff: null, confirmed: false, updatedBy: '', updatedAt: '' },
};
