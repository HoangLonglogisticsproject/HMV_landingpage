import { products } from '@/data/hmv';
import { own } from '@/lib/own';
import { productById } from '@/features/trade-desk/rules';

// What the Contact page reads from its URL: which inquiry type to open and which product to preselect. Nothing is created
// from the query string: a value is looked up in the controlled product list, and anything else is ignored.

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

/** @param {URLSearchParams} params @returns {{ lane: 'agriculture' | 'logistics' | 'sourcing' | 'fulfillment', product: string | undefined }} a valid product wins over a service */
export function contactSelection(params) {
  const product = resolveProduct(params.get('product'));
  return { lane: (!product && own(SERVICES, params.get('service'))) || 'agriculture', product };
}
