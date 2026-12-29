// Gift parcels from Vietnam (/send-gifts-from-vietnam): what operations say of each lane, and until when the page speaks of Tết.
// THE ONE FILE TO EDIT to open a lane, to change its dates or to end the campaign. Every other text of the page follows it, metadata
// included, and the page is rendered on each request, so a time written here takes effect by itself at that minute. To close a lane
// without a deployment: the lanes tab of the logistics sheet (next/inquiry/laneBoard.js), which can only narrow what is written here.
//
// A time is ISO in Vietnam's offset ('2027-01-20T17:00:00+07:00'): it means the same instant on every device. One that cannot be
// read confirms nothing: the lane waits, and the season is over.
//
// Three different things: the page being shown (PAGES in i18n/routes.js), a lane taking inquiries (`open` here), and HMV
// accepting a parcel, which only a person does, never the page.

/** The Tết wording as a whole. `on: false` ends it at once; the page then stays as the year-round gift service. */
export const SEASON = { on: true, endsAt: '2027-02-06T00:00:00+07:00' };

/**
 * `status`: 'pending' (operations have not confirmed the schedule: guide and draft only); 'open' (HMV takes inquiries); 'full' (no more
 * room before Tết); 'closed' (nothing is taken, now or for later). Anything else is closed.
 * `open` and `full` count only with `updatedBy` (who confirmed) and `updatedAt` (when, not in the future), and `open` before Tết only
 * with `cutoff`, the last moment a parcel for Tết can be handed over: without them the lane is still pending.
 * `yearRound`: whether operations also confirm the lane after the season; if not, it is pending again the minute Tết ends.
 * `waitlist`: whether HMV has approved taking names for a departure after Tết on a lane that is full or past its cut-off. While it is
 * false the visitor can prepare the text and nothing can be sent.
 * @type {Record<string, { status: string, cutoff: string | null, yearRound: boolean, waitlist: boolean, updatedBy: string, updatedAt: string }>}
 */
export const LANES = {
  US: { status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  AU: { status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  CA: { status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
};
