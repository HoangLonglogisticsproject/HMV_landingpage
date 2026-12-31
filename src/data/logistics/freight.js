// What a freight quotation is asked for, as the owner confirmed it on 2026-12-30: the choices of the Contact form's logistics service, the
// links that open it with one of them (/supply-chain, /logistics) and the record's words for the sales team (the English names).
//
// A market is where HMV quotes, in the owner's order: the U.S. is its strongest lane. It never says that a mode, a direction, a schedule or a
// cargo is available there, which HMV confirms for each shipment. Long Thanh is a plan of HMV's, not a service: it is no choice here.

/**
 * The switch of the freight quotation alone. `on: false`, then a deployment: the chooser, the way to it from the homepage and the two questions
 * go, every link opens the logistics form as it was before, and POST /api/logistics-inquiry takes the requests of either form all the same, a
 * page left open included.
 */
export const FREIGHT = { on: true };

/** What the customer needs a quotation for. The names fit a phone's select. Transit goes through the Vietnam–Cambodia gates and is
 * HMV Global Logistics's; road LTL between Vietnam and Cambodia has a form of its own. */
export const NEEDS = {
  sea: { en: 'Ocean freight', vi: 'Vận tải đường biển' },
  air: { en: 'Air freight', vi: 'Vận tải hàng không' },
  transit: { en: 'Transit cargo', vi: 'Hàng quá cảnh' },
  customs: { en: 'Customs and documents', vi: 'Hải quan và chứng từ' },
  unsure: { en: 'Advice needed', vi: 'Cần HMV tư vấn' },
};

/** The markets the logistics page names, in order. */
export const FREIGHT_MARKETS = ['us', 'indonesia', 'singapore', 'malaysia', 'taiwan', 'korea', 'canada'];

/** The country of the shipment outside Vietnam. */
export const MARKETS = {
  us: { en: 'United States', vi: 'Hoa Kỳ' },
  indonesia: { en: 'Indonesia', vi: 'Indonesia' },
  singapore: { en: 'Singapore', vi: 'Singapore' },
  malaysia: { en: 'Malaysia', vi: 'Malaysia' },
  taiwan: { en: 'Taiwan', vi: 'Đài Loan' },
  korea: { en: 'South Korea', vi: 'Hàn Quốc' },
  canada: { en: 'Canada', vi: 'Canada' },
  cambodia: { en: 'Cambodia', vi: 'Campuchia' },
  other: { en: 'Another country', vi: 'Nước khác' },
};

/** Where a quotation was asked for, by the `from` of its link: the record's CTA Source. Without one it is the Contact page's own, `contact_logistics`. */
export const QUOTE_SOURCES = { home: 'home_freight', supply_chain: 'supply_chain_freight', logistics: 'logistics_freight' };

/**
 * The Contact form opened on a freight quotation, with the choice the customer has just made; they can change it there.
 * @param {{ need?: keyof typeof NEEDS, market?: keyof typeof MARKETS, from?: keyof typeof QUOTE_SOURCES }} [chosen]
 */
export const quotePath = (chosen = {}) => `/contact?${new URLSearchParams({ service: 'logistics', ...(FREIGHT.on && chosen) })}`;
