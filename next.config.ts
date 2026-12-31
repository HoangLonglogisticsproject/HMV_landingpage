import { existsSync, readdirSync } from 'node:fs';
import type { NextConfig } from 'next';
import { INDEX_ALIASES, LOCALES, canonicalUrl, localizePath } from './src/i18n/routes.js';
import { isSiteIndexable } from './src/next/indexability.js';

// Fail-safe: every response carries noindex unless the deployment is the public production site (Vercel production,
// or SITE_INDEXABLE=true); SITE_INDEXABLE=false keeps it noindex. The robots metadata follows the same decision.
const indexable = isSiteIndexable(process.env);

// Collection URLs without a page of their own, in every locale. Requests with ?lang= skip these: proxy.ts resolves
// them in one hop.
const INDEX_URLS = Object.keys(INDEX_ALIASES).flatMap(path => LOCALES.map(locale => localizePath(path, locale)));

// The photographs of the prepared pages that this checkout has (src/next/media.ts).
const MEDIA = 'public/media';
const media = existsSync(MEDIA) ? readdirSync(MEDIA, { recursive: true }).map(file => String(file).replaceAll('\\', '/')).join(',') : '';

const nextConfig: NextConfig = {
  env: { HMV_MEDIA: media },
  // `next dev` would otherwise write its agent instructions into AGENTS.md, which the team owns.
  agentRules: false,
  // app/global-not-found.tsx: the server-rendered 404 for URLs without a route (two root layouts, no shared one).
  experimental: { globalNotFound: true },
  // 50: the hero photographs (PhotoHero), which decide when a page looks loaded on a phone. 75: every other image.
  images: { qualities: [50, 75] },
  headers() {
    const noindex = { source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] };
    // The homepage, made again now and then in season (src/next/homeEvent.tsx), as Vercel sends it to a browser. From this server alone the
    // browser would take the edge's `stale-while-revalidate` for itself: the page of its last visit, and requests that never settle.
    const home = LOCALES.map(locale => ({ source: localizePath('/', locale), headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] }));
    return Promise.resolve([...(indexable ? [] : [noindex]), ...(process.env.VERCEL_ENV ? [] : home)]);
  },
  redirects() {
    return Promise.resolve(INDEX_URLS.map(source => ({
      source,
      destination: canonicalUrl(source),
      permanent: true,
      missing: [{ type: 'query' as const, key: 'lang' }],
    })));
  },
};

export default nextConfig;
