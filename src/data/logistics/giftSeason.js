// Gift parcels from Vietnam (/send-gifts-from-vietnam): what operations say of each lane, and until when the site speaks of Tết.
// THE ONE FILE TO EDIT to open a lane, to change its dates or to end the campaign. Every other text follows it, metadata included: the
// page is rendered on each request and the event on the homepage follows within a minute, so a time written here takes effect by itself.
// To close a lane, or only its Tết offer, or to end the event, without a deployment: the lanes tab of the logistics sheet (next/inquiry/laneBoard.js), which
// can only narrow what is written here.
//
// A time is ISO in Vietnam's offset ('2027-01-20T17:00:00+07:00'): it means the same instant on every device. One that cannot be
// read confirms nothing: the lane waits, and the season is over.
//
// What the site shows first is another list (destinations.js FEATURED), and the conditions of a country a third (expressDestinations.js):
// a destination may be featured and stopped, or taken and not featured.
//
// Three different things: the page being shown (PAGES in i18n/routes.js), a lane taking inquiries (here), and HMV accepting a
// parcel, which only a person does, never the page.

/**
 * The Tết event as a whole. `on: false` ends it at once, everywhere; the gift service stays. `code`: its name in HMV's records; `name`: on
 * the site.
 * `endsAt`: the event and its clock stay on the homepage until then, whatever the lanes do (the owner, 2026-12-31).
 * `confirmBy`: from then on a lane without a confirmed schedule is no longer spoken of as one that may reach the family before Tết: the
 * event goes on, and says that a parcel sent now may arrive after it. Two weeks before Tết: a proposal of prudence, not a deadline of a lane.
 */
export const SEASON = {
  on: true,
  endsAt: '2027-02-06T00:00:00+07:00',
  confirmBy: '2027-01-23T00:00:00+07:00',
  code: 'TET_2027',
  name: { en: 'Lunar New Year 2027', vi: 'Tết Đinh Mùi 2027' },
};

/**
 * A lane has two offers, and neither waits for the other:
 * - for Tết, `status`: 'pending' (operations have not confirmed the schedule); 'open' (HMV takes inquiries, until `cutoff`, the last
 *   moment a parcel for Tết can be handed over); 'full' (no more room before Tết);
 * - the ordinary service, `yearRound`: whether operations have confirmed it. It then takes inquiries before, during and after the event.
 * `status: 'closed'`, or any word not named here, stops both.
 * What takes inquiries counts only with `updatedBy` (who confirmed) and `updatedAt` (when, not in the future). Stopping needs neither.
 * `waitlist`: whether HMV has approved taking names for a departure after Tết on a lane whose Tết offer is over and whose ordinary
 * service is not confirmed.
 * A lane that is offered and not closed also takes questions and requests for a quotation, whatever its schedule (season.js offerOf): a
 * person at HMV answers them, and nothing is accepted, booked or priced.
 * `listed`: whether the site puts the lane first and names it. One that is not listed is a country like any other: `ELSEWHERE` decides.
 * `supplied`: whether HMV has confirmed that it can supply the lane, so that it advises and quotes on it at once (the owner, 2027-01-01, for these
 * nine). `false`: the site takes the request all the same, and HMV looks into the route before it speaks of a price or a schedule.
 * `unread`, `eventOff` and `othersOff` are never written here: laneBoard.js sets them, while it cannot read what operations say, once they ended the event and
 * once they stopped every other country.
 * @type {Record<string, { listed: boolean, supplied: boolean, status: string, cutoff: string | null, yearRound: boolean, waitlist: boolean, updatedBy: string, updatedAt: string, unread?: boolean, eventOff?: boolean, othersOff?: boolean }>}
 */
export const LANES = {
  US: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  GB: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  AU: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  CA: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  KR: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  JP: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  SG: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  DE: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
  FR: { listed: true, supplied: true, status: 'pending', cutoff: null, yearRound: false, waitlist: false, updatedBy: '', updatedAt: '' },
};

/**
 * Every other country and territory (destinations.js): HMV takes a request to look into the route, for the event and the year round, and
 * promises none. A lane above that is not `listed` counts among them; one that is listed and not `supplied` does not. `on: false` ends that alone;
 * without a deployment: the row `Others` of the lanes tab, `closed`, or a row with the name of one country.
 */
export const ELSEWHERE = { on: true };
