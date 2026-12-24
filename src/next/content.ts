import 'server-only';
import { fetchArticleIndex, fetchArticles, resolveArticle } from '@/features/articles/api';
import { bundledArticle, bundledArticleIndex, listBundledArticles } from '@/features/articles/bundled';
import { fetchPage } from '@/features/pages/api';
import { bundledPage } from '@/features/pages/bundled';
import { cmsGet } from '@/next/cms';
import { LOCALES } from '@/i18n/routes';
import type { Lang, LocalePaths } from '@/next/seo';

// Content for the Next.js routes, in the state shapes the shared views render: bundled, or the CMS when
// CMS_CONTENT=true (server environment, read at build and at regeneration).
const CMS = process.env.CMS_CONTENT === 'true';
// Emergency takedown without the CMS (architecture §9.3): a listed slug answers 404 under every URL form that
// resolves to it and leaves the lists, the alternates and the sitemap. Slugs are per locale: list both
// translations' slugs to remove an article in both languages.
const BLOCKED = new Set((process.env.CMS_BLOCKED_SLUGS ?? '').split(',').map(s => s.trim()).filter(Boolean));
const INDEX_SIZE = 100; // the CMS maximum page size
const NOT_FOUND = { status: 'not-found' } as const;

type Slugs = Partial<Record<Lang, string>>;
const withoutBlocked = (slugs: Slugs): Slugs => Object.fromEntries(Object.entries(slugs).filter(([, s]) => !BLOCKED.has(s)));

export const loadPage = (key: string, lang: Lang) => (CMS ? fetchPage(cmsGet, { key, locale: lang }) : Promise.resolve(bundledPage(key, lang)));

// Site pages whose content comes from the CMS (key path → CMS page key). A CMS page locale may never have been
// published; that URL is a noindex "not published" page, so it is left out of hreflang and the sitemap.
const CMS_PAGES: Record<string, string> = { '/about': 'about' };

/** The site page's path in each language it is published in: every language for bundled pages. */
export async function sitePagePaths(path: string): Promise<LocalePaths> {
  const key = CMS ? CMS_PAGES[path] : undefined;
  const langs = LOCALES as Lang[];
  const live = key ? (await Promise.all(langs.map(lang => loadPage(key, lang)))).map(s => s.status === 'ready') : langs.map(() => true);
  return Object.fromEntries(langs.filter((_, i) => live[i]).map(lang => [lang, path]));
}

export async function loadArticleList(lang: Lang, pageSize = INDEX_SIZE) {
  if (!CMS) return listBundledArticles(lang, { pageSize });
  const items = (await fetchArticles(cmsGet, { locale: lang, pageSize })).filter(a => !BLOCKED.has(a.slug));
  return { status: items.length ? 'ready' : 'empty', items };
}

/** Every article as `{ en?: slug, vi?: slug }`. */
export async function loadArticleIndex() {
  const index: Slugs[] = CMS ? await fetchArticleIndex(cmsGet, { pageSize: INDEX_SIZE }) : bundledArticleIndex();
  return index.map(withoutBlocked).filter(slugs => Object.keys(slugs).length);
}

/**
 * The article slugs published in `lang` in the active content mode: every bundled article, or only what the CMS publishes.
 * The cassava page's guide cards and market module link to articles only from this set (ProductView `published`), so
 * they never lead to a page that answers 404 when CMS mode serves other articles than the bundled ones.
 */
export async function publishedArticleSlugs(lang: Lang) {
  // A CMS outage must not take the cassava page down: with no index, no article is known to be published, so none is linked.
  const index = await loadArticleIndex().catch((): Slugs[] => []);
  return new Set(index.flatMap(slugs => slugs[lang] ?? []));
}

/** ready | redirect (`to`: an English key path) | unavailable (published in `locale` only) | not-found. */
export async function loadArticle(lang: Lang, slug: string) {
  if (BLOCKED.has(slug)) return NOT_FOUND;
  const state = CMS ? await resolveArticle(cmsGet, { slug, lang }) : bundledResolution(lang, slug);
  if (state.status === 'redirect' && BLOCKED.has(state.to.split('/').pop() ?? '')) return NOT_FOUND;
  if (state.status === 'ready') return { ...state, article: { ...state.article, alternates: withoutBlocked(state.article.alternates) } };
  return state;
}

// Bundled pairs are known: the other language's slug redirects to this language's slug.
function bundledResolution(lang: Lang, slug: string) {
  const article = bundledArticle(slug, lang);
  if (!article) return NOT_FOUND;
  const own: string = article.alternates[lang];
  return own === slug ? { status: 'ready' as const, article } : { status: 'redirect' as const, to: `/blog/${own}` };
}
