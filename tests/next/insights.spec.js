// @ts-check
import { test, expect } from '../support/e2e.js';
import { abs, head, tags } from './html.js';
import { articles } from '../../src/data/articles/articles.js';

/**
 * HMV Insights (formerly EcoNews; PR #49): its URLs and name, the header, the footer and the home section that lead to it,
 * every bundled article listed newest first on the Insights page, and one article of each pillar on the homepage.
 */
const LISTS = [
  { lang: 'en', path: '/insights', name: 'HMV Insights', title: 'HMV Insights: Vietnam Trade & Logistics Guides', nav: 'Insights', href: a => `/blog/${a.slug.en}` },
  { lang: 'vi', path: '/vi/insights', name: 'Góc nhìn HMV', title: 'Góc nhìn HMV: kiến thức xuất nhập khẩu & logistics', nav: 'Góc nhìn', href: a => `/vi/tin-tuc/${a.slug.vi}` },
];
const newestFirst = [...articles].sort((a, b) => b.iso.localeCompare(a.iso));

for (const l of LISTS) {
  test(`${l.path}: the same URL, the new name, every article newest first in the server HTML`, async ({ request }) => {
    const res = await request.get(l.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const h = head(html);
    expect([h.title, h.h1, h.canonical]).toEqual([`${l.title} | HMV Global`, l.name, abs(l.path)]);
    expect(h.description.length).toBeLessThanOrEqual(160);
    const cards = tags(html, 'a').map(a => a.href).filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''));
    // The grid lists all twelve, newest first; the header and footer link the page itself, never an article.
    expect([...new Set(cards)]).toEqual(newestFirst.map(l.href));
    expect(html).not.toContain('EcoNews');
  });
}

test('the header, the footer and the home section lead to the Insights page; the homepage shows the newest article of each pillar', async ({ request }) => {
  for (const [home, l] of [['/', LISTS[0]], ['/vi', LISTS[1]]]) {
    const html = await (await request.get(home)).text();
    const links = [...html.matchAll(new RegExp(`<a\\b[^>]*href="${l.path}"[^>]*>([\\s\\S]*?)</a>`, 'g'))].map(m => m[1].replace(/<[^>]+>/g, '').trim());
    expect(links, home).toEqual(expect.arrayContaining([l.nav, l.name]));
    expect(links.length, home).toBeGreaterThanOrEqual(3);
    expect(html).not.toContain('EcoNews');
    const shown = tags(html, 'a').map(a => a.href).filter(href => /^\/(vi\/)?(blog|tin-tuc)\//.test(href ?? ''));
    const pillars = shown.map(href => articles.find(a => l.href(a) === href)?.pillar);
    expect(new Set(pillars).size, home).toBe(3);
    for (const [i, pillar] of pillars.entries()) expect(shown[i]).toBe(l.href(newestFirst.find(a => a.pillar === pillar)));
  }
});

/**
 * PR #50, what only a browser can measure on the Insights page: the articles start soon after the heading (not under 90–112 px of
 * global section padding), the grid keeps its three, two and one columns, the card images keep the 4:3 frame whole (the owner's
 * artwork is never cropped), the category label is readable (at least 4.5:1) and the metadata wraps instead of overflowing, the
 * titles are fully visible and the Read more links of a row line up. No horizontal scroll from 320 px.
 */
const channel = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const rgb = css => css.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);

for (const l of LISTS) {
  test(`${l.path}: the articles start soon after the heading, in three, two and one columns`, async ({ page }) => {
    for (const [width, columns] of [[1440, 3], [1100, 2], [768, 2], [390, 1], [320, 1]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(l.path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
      const heading = await page.locator('section[aria-labelledby="page-title"]').boundingBox();
      const legend = await page.locator('main dl').first().boundingBox();
      expect(legend.y - (heading.y + heading.height), `${width}px: heading band to the legend`).toBeLessThan(64);
      const grid = await page.locator('.insight-grid').boundingBox();
      expect(grid.y - (legend.y + legend.height), `${width}px: legend to the cards`).toBeLessThan(48);
      const lefts = await page.locator('.insight-card').evaluateAll(cards => [...new Set(cards.map(card => Math.round(card.getBoundingClientRect().left)))]);
      expect(lefts.length, `${width}px columns`).toBe(columns);
      // The first row of cards is in the first viewport from a laptop up, so the articles are found without scrolling past a void.
      if (width >= 1100) expect((await page.locator('.insight-card').first().boundingBox()).y).toBeLessThan(900);
    }
  });

  test(`${l.path}: the thumbnails keep the 4:3 frame whole, the titles are fully visible and the Read more links line up`, async ({ page }) => {
    for (const width of [1440, 768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(l.path);
      await page.evaluate(() => { for (const img of document.images) img.loading = 'eager'; });
      await expect.poll(() => page.evaluate(() => [...document.querySelectorAll('.insight-card img')].every(img => img.complete && img.naturalWidth > 0))).toBe(true);
      const cards = await page.locator('.insight-card').evaluateAll(nodes => nodes.map(card => {
        const figure = card.querySelector('figure').getBoundingClientRect();
        const img = card.querySelector('img');
        const title = card.querySelector('h3');
        const more = card.querySelector('em').getBoundingClientRect();
        return {
          href: card.getAttribute('href'), top: Math.round(card.getBoundingClientRect().top), moreBottom: Math.round(more.bottom),
          frame: figure.width / figure.height, natural: img ? img.naturalWidth / img.naturalHeight : null,
          titleClipped: title.scrollHeight > title.clientHeight + 1, fit: img ? getComputedStyle(img).objectFit : null,
        };
      }));
      expect(cards.length).toBe(12);
      for (const card of cards) {
        expect(Math.abs(card.frame - 4 / 3), `${width}px ${card.href}: 4:3 frame`).toBeLessThan(0.02);
        expect(card.titleClipped, `${width}px ${card.href}: title`).toBe(false);
        // An illustration (the owner's artwork) fills its 4:3 frame exactly: nothing is cropped.
        if (/comparing-agricultural|negotiating-long-term|so-sanh-bao-gia|dam-phan-hop-dong|fob-vs-cif|fob-va-cif|cargo-arrived|hang-ve-cang|demurrage|phi-dem-det/.test(card.href)) {
          expect(Math.abs(card.natural - 4 / 3), `${width}px ${card.href}: artwork ratio`).toBeLessThan(0.02);
        }
      }
      // Cards of one row: their Read more links end on the same line.
      const rows = Map.groupBy(cards, card => card.top);
      for (const row of rows.values()) expect(new Set(row.map(card => card.moreBottom)).size, `${width}px row`).toBe(1);
    }
  });

  test(`${l.path}: the category label is readable and the metadata wraps instead of overflowing`, async ({ page }) => {
    for (const width of [1440, 320]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(l.path);
      const first = page.locator('.insight-meta').first();
      const style = await first.evaluate(el => ({ wrap: getComputedStyle(el).flexWrap, gap: getComputedStyle(el).rowGap, color: getComputedStyle(el.querySelector('span')).color }));
      expect(style.wrap).toBe('wrap');
      expect(parseFloat(style.gap)).toBeGreaterThan(0);
      // The category is --farm-green-ink on white: at least 4.5:1 (the old --farm-green was 2.5:1).
      expect(contrast(rgb(style.color), [255, 255, 255]), `${width}px category contrast`).toBeGreaterThanOrEqual(4.5);
      const overflow = await page.locator('.insight-meta').evaluateAll(metas => metas.filter(meta => [...meta.children].some(child => child.getBoundingClientRect().right > meta.closest('.insight-card').getBoundingClientRect().right + 0.5)).length);
      expect(overflow, `${width}px: a label past its card`).toBe(0);
    }
  });
}

test('the article metadata wraps and its category is readable too', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/blog/comparing-agricultural-supplier-quotations');
  const meta = page.locator('.article-meta');
  const style = await meta.evaluate(el => ({ wrap: getComputedStyle(el).flexWrap, color: getComputedStyle(el.querySelector('span')).color, right: Math.max(...[...el.children].map(c => c.getBoundingClientRect().right)) }));
  expect(style.wrap).toBe('wrap');
  expect(contrast(rgb(style.color), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
  expect(style.right).toBeLessThanOrEqual(320);
  // In-text links are Core Blue (9:1), not the 4.1:1 sky blue.
  const link = await page.locator('.article-body p a').first().evaluate(el => getComputedStyle(el).color);
  expect(contrast(rgb(link), [255, 255, 255])).toBeGreaterThanOrEqual(4.5);
});