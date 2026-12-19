import { afterEach, test, vi } from 'vitest';
import assert from 'node:assert/strict';
import { articles } from '@/data/articles/articles.js';

// The content loader runs here outside a server component environment.
vi.mock('server-only', () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
  vi.doUnmock('@/features/articles/api');
});

test('bundled mode: every bundled article is published, by language', async () => {
  const { publishedArticleSlugs } = await import('@/next/content.ts');
  assert.deepEqual([...await publishedArticleSlugs('en')], articles.map(a => a.slug.en));
  assert.deepEqual([...await publishedArticleSlugs('vi')], articles.map(a => a.slug.vi));
});

test('CMS mode: only what the CMS publishes; an unreadable index leaves none and never throws', async () => {
  vi.stubEnv('CMS_CONTENT', 'true');
  vi.resetModules();
  const fetchArticleIndex = vi.fn()
    .mockResolvedValueOnce([{ en: 'cms-article', vi: 'bai-cms' }, { en: 'english-only' }])
    .mockRejectedValueOnce(new Error('the CMS is down'));
  vi.doMock('@/features/articles/api', () => ({ fetchArticleIndex, fetchArticles: vi.fn(), resolveArticle: vi.fn() }));
  const { publishedArticleSlugs } = await import('@/next/content.ts');
  assert.deepEqual([...await publishedArticleSlugs('en')], ['cms-article', 'english-only']);
  // The bundled guides and the market update are not CMS articles: none is published, so the cassava page links none.
  assert.equal((await publishedArticleSlugs('vi')).size, 0);
  assert.equal(fetchArticleIndex.mock.calls.length, 2);
});
