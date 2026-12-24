import { baseUrl } from '@/data/hmv';
import { localizePath } from './routes';

/**
 * The one formatter for absolute page URLs: canonical, hreflang, og:url, the sitemap and the structured data all use it, so
 * they are the same strings. The root is the bare origin, which is also how Next.js writes it in head tags.
 * @param {string} path English key path @param {string} lang
 */
export function absoluteUrl(path, lang) {
  const localized = localizePath(path, lang);
  return localized === '/' ? baseUrl : `${baseUrl}${localized}`;
}
