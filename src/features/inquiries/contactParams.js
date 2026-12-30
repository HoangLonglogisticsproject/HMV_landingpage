import { products } from '@/data/hmv';
import { FREIGHT, MARKETS, NEEDS, QUOTE_SOURCES } from '@/data/logistics/freight';
import { delocalizePath } from '@/i18n/routes';
import { own } from '@/lib/own';
import { productById } from '@/features/trade-desk/rules';

// What the Contact page reads from its URL: which inquiry type to open and which product, or which freight quotation, to preselect. Nothing
// is created from the query string: a value is looked up in its controlled list, and anything else is ignored.

// The lane each `?service=` value opens ('cross-border' is a historical link's).
const SERVICES = { logistics: 'logistics', 'cross-border': 'logistics', sourcing: 'sourcing', fulfillment: 'fulfillment' };

/**
 * The controlled product id a `?product=` value stands for: an id, or a historical link's English product label
 * ("Cavendish bananas", compared ignoring case); undefined for anything else.
 */
export function resolveProduct(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return undefined;
  return (productById(text) ?? products.find(p => p.en.toLowerCase() === text.toLowerCase()))?.id;
}

// The lane of a page whose subject is one service's, for a buyer who comes from it by a plain link (the header, the footer).
const PAGE_LANES = {
  '/logistics': 'logistics',
  '/logistics/vietnam-cambodia-consolidation': 'logistics',
  '/supply-chain': 'logistics',
  '/packaging-logistics': 'logistics',
  '/regulations': 'logistics',
  '/trade-solutions': 'sourcing',
  '/ecosystem/commerce-network': 'fulfillment',
};

/**
 * The page of this site the buyer was on just before (English key path), or '': read from the browser's own history of this tab,
 * or from the page that opened the tab. Nothing is stored or sent: it only opens the form where the buyer already was. While the
 * router renders, the current entry may still be the page before: the last one that is not this page is right either way. A browser
 * without that history opens the form as usual: its referrer alone may be a page left long ago.
 */
export function pageBefore() {
  const history = /** @type {any} */ (globalThis).navigation;
  if (!history?.currentEntry) return '';
  const visited = history.entries().slice(0, history.currentEntry.index + 1).map(entry => entry.url);
  return [document.referrer, ...visited]
    .filter(url => url && URL.canParse(url) && new URL(url).origin === location.origin)
    .map(url => delocalizePath(new URL(url).pathname).path)
    .findLast(path => path !== '/contact') ?? '';
}

/** The `?need=`, `?market=` and `?from=` of a link to a freight quotation (data/logistics/freight.js quotePath): those of the lists only. */
function quoteChoices(params) {
  const chosen = [['need', NEEDS], ['market', MARKETS], ['from', QUOTE_SOURCES]].map(([name, list]) => [name, params.get(name), list]);
  return Object.fromEntries(chosen.filter(([, id, list]) => own(list, id)).map(([name, id]) => [name, id]));
}

/**
 * What the form opens with: the URL's word first (a valid product wins over a service), else the page before. A start the buyer sees
 * and can change, never an answer given for them: `fromPage` marks a product no link named; `need` and `market` are what they chose on
 * the page whose link they followed, `from`.
 * @param {URLSearchParams} params @param {string} [before] pageBefore()
 * @returns {{ lane: 'agriculture' | 'logistics' | 'sourcing' | 'fulfillment', product: string | undefined, fromPage?: boolean, need?: string, market?: string, from?: string }}
 */
export function contactSelection(params, before = '') {
  if (params.has('product') || params.has('service')) {
    const product = resolveProduct(params.get('product'));
    const lane = (!product && own(SERVICES, params.get('service'))) || 'agriculture';
    return { lane, product, ...(FREIGHT.on && lane === 'logistics' && quoteChoices(params)) };
  }
  const product = resolveProduct(/^\/products\/([^/]+)/.exec(before)?.[1]);
  return { lane: own(PAGE_LANES, before) ?? 'agriculture', product, fromPage: Boolean(product) };
}
