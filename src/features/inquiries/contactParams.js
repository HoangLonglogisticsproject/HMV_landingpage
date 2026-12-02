import { products } from '@/data/hmv';
import { productById } from '@/features/trade-desk/rules';

// What the Contact page reads from its URL: which inquiry type to open and which product to preselect. Nothing is created
// from the query string: a value is looked up in the controlled product list, and anything else is ignored.

// `?service=` values of the logistics links (the logistics hub's call to action and its cross-border section).
const LOGISTICS = new Set(['logistics', 'cross-border']);

/**
 * The controlled product id a `?product=` value stands for: an id, or a historical link's English product label
 * ("Cavendish bananas", compared ignoring case); undefined for anything else.
 */
export function resolveProduct(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) return undefined;
  return (productById(text) ?? products.find(p => p.en.toLowerCase() === text.toLowerCase()))?.id;
}

/** @param {URLSearchParams} params @returns {{ lane: 'agriculture' | 'logistics', product: string | undefined }} a valid product wins over a service */
export function contactSelection(params) {
  const product = resolveProduct(params.get('product'));
  return { lane: !product && LOGISTICS.has(params.get('service')) ? 'logistics' : 'agriculture', product };
}
