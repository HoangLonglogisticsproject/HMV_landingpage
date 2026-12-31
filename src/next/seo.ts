// Next.js metadata adapter. Titles and descriptions come from the shared
// views/meta.js; URLs from the shared route contract, so canonical, hreflang and links cannot disagree.
import type { Metadata } from 'next';
import { architecture } from '@/data/ecosystem/architecture';
import { baseUrl } from '@/data/hmv';
import { absoluteUrl } from '@/i18n/absoluteUrl';
import { LOCALES, pageLocales } from '@/i18n/routes';
import { isSiteIndexable } from './indexability';

export type Lang = 'en' | 'vi';
/** A site locale, or a page-scoped one (i18n/routes.js PAGE_LOCALES). */
export type PageLang = Lang | 'zh-CN' | 'ko';

// The same decision as the X-Robots-Tag header in next.config.ts: noindex except on the public production site.
const indexable = isSiteIndexable(process.env);
const NOINDEX = { index: false, follow: false };

const SITE_NAME = 'HMV Global';

const OG_LOCALE: Record<string, string> = { en: 'en_US', vi: 'vi_VN', 'zh-CN': 'zh_CN', ko: 'ko_KR' };
// Drawn at build time (app/og-image.png/route.tsx) from the logo, the trade map and the four brand names.
const OG_IMAGE = { url: '/og-image.png', width: 1200, height: 630, alt: `HMV Global: an international B2B trade ecosystem. ${architecture('en').brands.map((brand: { name: string }) => brand.name).join(', ')}.` };

export const rootMetadata: Metadata = {
  metadataBase: new URL(baseUrl),
  title: { template: `%s | ${SITE_NAME}`, default: SITE_NAME },
  icons: { icon: '/favicon.png' },
  robots: indexable ? undefined : NOINDEX,
};

/** English key path of a page per locale; only the locales the page exists in. */
export type LocalePaths = Partial<Record<Lang, string>>;

/** The page-scoped locales of a page, whose URLs come from its English key path. */
export const scopedLocales = (paths: LocalePaths) => (paths.en ? (pageLocales(paths.en) as PageLang[]) : []);

/**
 * The page's hreflang set, also its sitemap alternates: absolute URL per locale, its page-scoped locales, plus
 * `x-default` (English). Empty when the page exists in one locale only (SEO spec §7.3).
 */
export function alternateUrls(paths: LocalePaths): Record<string, string> {
  const langs = (LOCALES as Lang[]).filter(lang => paths[lang]);
  if (langs.length < 2) return {};
  const urls = Object.fromEntries([
    ...langs.map(lang => [lang, absoluteUrl(paths[lang]!, lang)]),
    ...scopedLocales(paths).map(lang => [lang, absoluteUrl(paths.en!, lang)]),
  ]);
  return { ...urls, 'x-default': urls.en };
}

/**
 * Metadata for the page at English key path `path` in `lang`. `languages`: the key path per locale when the page
 * does not exist in both locales under the same key (CMS articles). `noindex`: a not-published state, which gets
 * no canonical or alternates.
 */
export function pageMetadata({ lang, path, title, description, image, languages = { en: path, vi: path }, noindex = false }: {
  lang: PageLang;
  path: string;
  title: string;
  description: string;
  /** The page's own picture for a shared link, 1200 × 630 (media.ts shareImage); without one, the site's. */
  image?: { url: string; alt: string };
  languages?: LocalePaths;
  noindex?: boolean;
}): Metadata {
  const url = absoluteUrl(path, lang);
  // A brand's page ends its title with the brand's own name, which has the parent's in it: said once.
  const branded = title.includes(`| ${SITE_NAME}`);
  const fullTitle = branded ? title : `${title} | ${SITE_NAME}`;
  const alternates = alternateUrls(languages);
  const shared = image ? { ...image, width: 1200, height: 630 } : OG_IMAGE;
  const others = Object.keys(alternates).filter(l => l !== lang && l !== 'x-default').map(l => OG_LOCALE[l]);
  return {
    title: branded ? { absolute: title } : title,
    description,
    ...(noindex ? { robots: NOINDEX } : { alternates: { canonical: url, languages: alternates } }),
    openGraph: {
      type: 'website',
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url,
      locale: OG_LOCALE[lang],
      alternateLocale: others.length ? others : undefined,
      images: [shared],
    },
    twitter: { card: 'summary_large_image', title: fullTitle, description, images: [shared.url] },
  };
}
