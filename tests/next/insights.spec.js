// @ts-check
import { test, expect } from '@playwright/test';
import { abs, head, tags } from './html.js';
import { articles } from '../../src/data/articles.js';

/**
 * HMV Insights (formerly EcoNews; PR #49): the same URLs, the new name in the header, footer and home section, every
 * bundled article listed newest first on the Insights page, and the home section's agricultural order unchanged.
 */
const LISTS = [
  { lang: 'en', path: '/insights', name: 'HMV Insights', href: a => `/blog/${a.slug.en}` },
  { lang: 'vi', path: '/vi/insights', name: 'Góc nhìn HMV', href: a => `/vi/tin-tuc/${a.slug.vi}` },
];
const newestFirst = [...articles].sort((a, b) => b.iso.localeCompare(a.iso));

for (const l of LISTS) {
  test(`${l.path}: the same URL, the new name, every article newest first in the server HTML`, async ({ request }) => {
    const res = await request.get(l.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.title, h.h1, h.canonical]).toEqual([`${l.name} | HMV Global`, l.name, abs(l.path)]);
    expect(h.description.length).toBeLessThanOrEqual(160);
    const cards = tags(html, 'a').map(a => a.href).filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''));
    // The grid lists all twelve, newest first; the header and footer link the page itself, never an article.
    expect([...new Set(cards)]).toEqual(newestFirst.map(l.href));
    expect(html).not.toContain('EcoNews');
  });
}

test('the header, the footer and the home section carry the new name, and the home section keeps its agricultural articles', async ({ request }) => {
  for (const [home, l] of [['/', LISTS[0]], ['/vi', LISTS[1]]]) {
    const html = await (await request.get(home)).text();
    // The visible text of every link to the Insights page (header and footer at least).
    const links = [...html.matchAll(new RegExp(`<a\\b[^>]*href="${l.path}"[^>]*>([\\s\\S]*?)</a>`, 'g'))].map(m => m[1].replace(/<[^>]+>/g, '').trim());
    expect(links.filter(text => text === l.name).length, home).toBeGreaterThanOrEqual(2);
    expect(html).toContain('HMV INSIGHTS');
    expect(html).not.toContain('EcoNews');
    const articleHrefs = tags(html, 'a').map(a => a.href).filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''));
    expect(articleHrefs).toEqual(articles.slice(0, 3).map(l.href));
  }
});
