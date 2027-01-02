// Where a parcel is handed over to HMV in Vietnam: the points, their hours, and the days on which all of them are closed. Changed here alone.
//
// HANDOVER is the public site's, and empty: HMV has confirmed no address, hours or holidays yet, and until it has the page says that HMV makes contact.
// HANDOVER_SAMPLE is a review copy's, marked as an example on the page. Where HMV collects, and for how much, is a price and comes with the tariff
// (next/parcels/tariff.js, the add-on `pickup`). When a point is open: features/parcels/opening.js.
//
// A point: `area`, its place among the areas of Vietnam (localities.js), by which the one nearest to the sender comes first; `name` and `address`, by
// language; `hours`, lines of `days` (0 is Sunday, 6 Saturday), `from` and `to`. `closed`: the first and the last day of each holiday, Vietnam's calendar.
const t = (en, vi) => lang => (lang === 'vi' ? vi : en);

export const HANDOVER = { points: [], closed: [] };

export const HANDOVER_SAMPLE = {
  points: [
    {
      id: 'south', area: 'tp-ho-chi-minh', name: t('Example point, south', 'Điểm nhận ví dụ miền Nam'),
      address: t('1 Example Street, Example Ward, Ho Chi Minh City', '1 Đường Ví Dụ, Phường Ví Dụ, TP. Hồ Chí Minh'),
      hours: [{ days: [1, 2, 3, 4, 5], from: '08:00', to: '17:00' }, { days: [6], from: '08:00', to: '12:00' }],
    },
    {
      id: 'north', area: 'ha-noi', name: t('Example point, north', 'Điểm nhận ví dụ miền Bắc'),
      address: t('2 Example Street, Example Ward, Hanoi', '2 Đường Ví Dụ, Phường Ví Dụ, Hà Nội'),
      hours: [{ days: [1, 2, 3, 4, 5], from: '08:30', to: '16:30' }],
    },
  ],
  closed: [{ from: '2027-02-04', until: '2027-02-10' }],
};
