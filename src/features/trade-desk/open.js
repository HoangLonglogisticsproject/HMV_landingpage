// Opens the HMV Trade Desk (TradeDeskHost, mounted once in SiteShell) from any page or CTA, without sharing state. `product`: a product id to preselect; `source`: a slug for analytics (where it was opened). `segment`: the buyer segment of the page (golden passion fruit's: export, foodservice, retail), which adapts the volume question and its units; it is never sent to analytics or in the inquiry (the page, `sourcePage`, is). `destination` and `volume` ({ amount, unit }): answers the opener already asked (the Quick RFQ), used with a `product`: the conversation starts at the next question. Never sent to analytics.
export const OPEN_TRADE_DESK = 'open-hmv-trade-desk';

/**
 * `mode: 'sourcing'` opens the desk on a sourcing request for a product outside the catalogue.
 * @param {{ product?: string, source?: string, segment?: string, mode?: 'sourcing', destination?: string, volume?: { amount: string, unit: string } }} [detail]
 */
export const openTradeDesk = (detail = {}) =>
  window.dispatchEvent(new CustomEvent(OPEN_TRADE_DESK, { detail: Object.fromEntries(Object.entries(detail).filter(([, value]) => value)) }));
