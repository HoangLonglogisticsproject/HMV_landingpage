// Bundled HMV Insights articles (data/articles.js) in the view shape the CMS client returns (api.js).
// Pure, no hooks or transport: used by the Next.js routes (src/next/content.ts, src/next/article.tsx).
import { photos } from '@/data/hmv';
import { articles, articleSlug, findArticle } from '@/data/articles';
import { cassavaEvidence } from '@/data/cassavaEvidence';
import logisticsArtwork from '@/assets/blog/hmv-logistics-intelligence.webp';
import fobCifArtwork from '@/assets/blog/hmv-fob-cif-trade-intelligence.webp';
import { assetSrc } from '@/lib/utils';

const dims = { farm: [1280, 960], factory: [768, 1024], farmTeam: [1308, 1600] };
// Article images by key: the site's photographs (data/hmv.js), the cassava supply evidence as `cassava-<id>`, and the
// owner's two editorial illustrations (4:3, with the HMV logo and a title in the picture: never cropped, ArticleView).
const IMAGES = {
  ...Object.fromEntries(Object.entries(dims).map(([key, [width, height]]) => [key, { src: photos[key], width, height }])),
  ...Object.fromEntries(cassavaEvidence.photos.map(p => [`cassava-${p.id}`, p])),
  'blog-logistics': { src: assetSrc(logisticsArtwork), width: 1448, height: 1086 },
  'blog-fob-cif': { src: assetSrc(fobCifArtwork), width: 1448, height: 1086 },
};

// Inline links in bundled copy: `[text](/path)`, a Tiptap link mark, so RichText renders and checks them like CMS links.
// A linear scan rather than a regular expression (no backtracking); copy has no other square brackets.
function inline(text) {
  const nodes = [];
  let rest = text;
  for (;;) {
    const open = rest.indexOf('[');
    const middle = open < 0 ? -1 : rest.indexOf('](', open);
    const close = middle < 0 ? -1 : rest.indexOf(')', middle);
    if (close < 0) break;
    if (open > 0) nodes.push({ type: 'text', text: rest.slice(0, open) });
    nodes.push({ type: 'text', text: rest.slice(open + 1, middle), marks: [{ type: 'link', attrs: { href: rest.slice(middle + 2, close) } }] });
    rest = rest.slice(close + 1);
  }
  if (rest) nodes.push({ type: 'text', text: rest });
  return nodes;
}

// A list item: `[bold lead, text]` or plain text.
const listItem = b => ({ type: 'listItem', content: [{ type: 'paragraph', content: Array.isArray(b) ? [{ type: 'text', text: b[0], marks: [{ type: 'bold' }] }, ...inline(` ${b[1]}`)] : inline(b) }] });
const LISTS = { ul: 'bulletList', ol: 'orderedList' };

function toNode([tag, c]) {
  // The China cassava chips share table (features/cassava-market/MarketShares): a marker the article views replace, never CMS content.
  if (tag === 'market') return { type: 'marketShares' };
  if (tag === 'h2' || tag === 'h3') return { type: 'heading', attrs: { level: Number(tag[1]) }, content: [{ type: 'text', text: c }] };
  if (LISTS[tag]) return { type: LISTS[tag], content: c.map(listItem) };
  return { type: 'paragraph', content: inline(c) };
}

/** Bundled copy blocks (['p' | 'h2', text], ['ul' | 'ol', [[bold, text] | text]] or ['market']) as a Tiptap document for RichText. */
export const toDoc = blocks => ({ type: 'doc', content: blocks.map(toNode) });

// A list item that opens with a **bold lead**: [lead, text]; otherwise the text.
function markdownItem(item) {
  const end = item.startsWith('**') ? item.indexOf('**', 2) : -1;
  return end > 2 ? [item.slice(2, end), item.slice(end + 2).trim()] : item;
}
const ORDERED = /^\d{1,2}\. /;
function markdownBlock(lines) {
  const [first] = lines;
  if (first.startsWith('## ')) return ['h2', first.slice(3)];
  if (first.startsWith('- ')) return ['ul', lines.map(line => markdownItem(line.slice(2)))];
  if (ORDERED.test(first)) return ['ol', lines.map(line => markdownItem(line.replace(ORDERED, '')))];
  return ['p', lines.join(' ')];
}

/**
 * A body written as Markdown text (data/commercialIntelligenceArticles.js) as the blocks of `toDoc`: blocks are separated by
 * a blank line; "## " is a heading, lines of "1. " or "- " a numbered or bullet list whose items may open with a **bold
 * lead**, anything else a paragraph; inline links stay `[text](path)`. Only the forms the bundled articles use.
 */
export function fromMarkdown(text) {
  const blocks = [];
  let lines = [];
  for (const line of [...text.split('\n').map(l => l.trim()), '']) {
    if (line) {
      lines.push(line);
    } else if (lines.length) {
      blocks.push(markdownBlock(lines));
      lines = [];
    }
  }
  return blocks;
}

// An article body: blocks, or Markdown text.
const blocksOf = body => (typeof body === 'string' ? fromMarkdown(body) : body);

function staticView(a, lang) {
  const image = IMAGES[a.image];
  return {
    key: a.id,
    slug: articleSlug(a),
    alternates: { ...a.slug },
    title: a.title[lang],
    metaTitle: a.title[lang],
    description: a.description[lang],
    category: a.category[lang],
    // The HMV Insights pillar ('logistics' | 'commercial' | 'agricultural'); CMS articles have none.
    pillar: a.pillar,
    author: null,
    date: { iso: a.iso, label: a.date[lang] },
    // `illustration`: an AI-generated editorial illustration, shown whole and captioned as such (ArticleView, ArticleGrid).
    image: image?.src ? { src: image.src, width: image.width, height: image.height, alt: a.alt[lang], position: a.imagePosition, illustration: a.illustration === true } : null,
    // An article without an image may have an editorial cover: an original SVG graphic with a short title (EditorialCover).
    cover: a.cover ? { kind: a.cover.kind, title: a.cover.title[lang] } : null,
    content: toDoc(blocksOf(a.body[lang])),
    cta: a.cta[lang],
    product: a.product,
    // The analytics source of the article's HMV Trade Desk call to action, where it has one (ArticleView).
    tradeDesk: a.tradeDesk?.[lang],
    // The button's own label where the article has one (the market update, the logistics guides), else the article page's shared one.
    ctaLabel: a.ctaButton?.[lang],
    // The guides' call to action is a lane of the Contact page (logistics or agriculture), not the Trade Desk (ArticleView).
    lane: a.lane,
  };
}

/** Every bundled article as `{ en, vi }` slugs (the same shape as the CMS index). */
export const bundledArticleIndex = () => articles.map(a => ({ ...a.slug }));

export const listBundledArticles = (lang, { pageSize }) => ({
  status: 'ready',
  items: articles.slice(0, pageSize).map(a => staticView(a, lang)),
});

/** The article with this slug (in either language) as rendered in `lang`, or null. */
export function bundledArticle(slug, lang) {
  const a = findArticle(slug);
  return a ? staticView(a, lang) : null;
}
