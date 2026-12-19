// Bundled HMV Insights articles (data/articles/articles.js) in the view shape the CMS client returns (api.js).
// Pure, no hooks or transport: used by the Next.js routes (src/next/content.ts, src/next/article.tsx).
import { photos } from '@/data/hmv';
import { articles, articleSlug, findArticle } from '@/data/articles/articles';
import { cassavaEvidence } from '@/data/cassava/cassavaEvidence';
import logisticsArtwork from '@/assets/blog/hmv-logistics-intelligence.webp';
import fobCifArtwork from '@/assets/blog/hmv-fob-cif-trade-intelligence.webp';
import quotationArtwork from '@/assets/blog/hmv-supplier-quotation-comparison.webp';
import agreementArtwork from '@/assets/blog/hmv-long-term-supply-agreement.webp';
import { hasOwn, own } from '@/lib/own';
import { assetSrc } from '@/lib/utils';

const dims = { farm: [1280, 960], factory: [768, 1024], farmTeam: [1308, 1600] };
// Article images by key: the site's photographs (data/hmv.js), the cassava supply evidence as `cassava-<id>`, and the
// owner's four editorial illustrations (4:3, with the HMV logo and a title in the picture: never cropped, ArticleView).
const IMAGES = {
  ...Object.fromEntries(Object.entries(dims).map(([key, [width, height]]) => [key, { src: photos[key], width, height }])),
  ...Object.fromEntries(cassavaEvidence.photos.map(p => [`cassava-${p.id}`, p])),
  'blog-logistics': { src: assetSrc(logisticsArtwork), width: 1448, height: 1086 },
  'blog-fob-cif': { src: assetSrc(fobCifArtwork), width: 1448, height: 1086 },
  'blog-supplier-quotation': { src: assetSrc(quotationArtwork), width: 1448, height: 1086 },
  'blog-supply-agreement': { src: assetSrc(agreementArtwork), width: 1448, height: 1086 },
};

// Inline copy in bundled articles, as Tiptap text nodes: `[text](/path)` is a link mark (RichText renders and checks it like a
// CMS link), `**text**` bold and `*text*` italic. A linear scan rather than a regular expression (no backtracking); only a
// complete span counts, so a lone `*` or an unclosed `[` stays text.
const marked = (nodes, mark) => nodes.map(node => ({ ...node, marks: [...(node.marks ?? []), mark] }));

// The link that opens at `at` (a `[`): where it ends, and its text node.
function linkAt(text, at) {
  const close = text.indexOf(']', at);
  const end = close >= 0 && text[close + 1] === '(' ? text.indexOf(')', close) : -1;
  if (end < 0) return null;
  const label = { type: 'text', text: text.slice(at + 1, close) };
  return { end: end + 1, nodes: marked([label], { type: 'link', attrs: { href: text.slice(close + 2, end) } }) };
}

// The bold (`**`) or italic (`*`) span that opens at `at`. Its text starts and ends with a non-space, so `2 * 3 * 4` is no emphasis.
function emphasisAt(text, at) {
  const bold = text.startsWith('**', at);
  const width = bold ? 2 : 1;
  const close = text.indexOf(bold ? '**' : '*', at + width);
  if (close <= at + width || /\s/.test(text[at + width]) || /\s/.test(text[close - 1])) return null;
  return { end: close + width, nodes: marked(inline(text.slice(at + width, close)), { type: bold ? 'bold' : 'italic' }) };
}

function spanAt(text, at) {
  if (text[at] === '[') return linkAt(text, at);
  if (text[at] === '*') return emphasisAt(text, at);
  return null;
}

function inline(text) {
  const nodes = [];
  let from = 0;
  let at = 0;
  while (at < text.length) {
    const span = spanAt(text, at);
    if (!span) {
      at++;
      continue;
    }
    if (at > from) nodes.push({ type: 'text', text: text.slice(from, at) });
    nodes.push(...span.nodes);
    from = span.end;
    at = span.end;
  }
  if (from < text.length) nodes.push({ type: 'text', text: text.slice(from) });
  return nodes;
}

// A list item: `[bold lead, text]` or plain text.
const listItem = b => ({ type: 'listItem', content: [{ type: 'paragraph', content: Array.isArray(b) ? [{ type: 'text', text: b[0], marks: [{ type: 'bold' }] }, ...inline(` ${b[1]}`)] : inline(b) }] });
const LISTS = { ul: 'bulletList', ol: 'orderedList' };

// Embeds: a block that stands for a component the article views render (features/articles/ArticleBody) instead of text. By
// block name, the node type that marks the place: the China cassava chips share table, the hypothetical quotation comparison
// and the download card of the supplier quotation checklist. Markers for the views, never CMS content (the CMS cannot
// produce these node types).
const EMBEDS = { market: 'marketShares', 'quotation-example': 'quotationExample', 'resource-download': 'resourceDownload' };

function toNode([tag, c]) {
  if (hasOwn(EMBEDS, tag)) return { type: EMBEDS[tag] };
  if (tag === 'h2' || tag === 'h3') return { type: 'heading', attrs: { level: Number(tag[1]) }, content: [{ type: 'text', text: c }] };
  const list = own(LISTS, tag);
  if (list) return { type: list, content: c.map(listItem) };
  // A question or line to put to a supplier, set apart from the text (the article body's blockquote style).
  if (tag === 'quote') return { type: 'blockquote', content: [{ type: 'paragraph', content: inline(c) }] };
  return { type: 'paragraph', content: inline(c) };
}

/**
 * Bundled copy blocks (['p' | 'h2' | 'h3' | 'quote', text], ['ul' | 'ol', [[bold, text] | text]] or an embed: ['market'],
 * ['quotation-example'] or ['resource-download']) as a Tiptap document for RichText.
 */
export const toDoc = blocks => ({ type: 'doc', content: blocks.map(toNode) });

// A list item that opens with a **bold lead**: [lead, text]; otherwise the text.
function markdownItem(item) {
  const end = item.startsWith('**') ? item.indexOf('**', 2) : -1;
  return end > 2 ? [item.slice(2, end), item.slice(end + 2).trim()] : item;
}
const ORDERED = /^\d{1,2}\. /;
function markdownBlock(lines) {
  const [first] = lines;
  if (first.startsWith('### ')) return ['h3', first.slice(4)];
  if (first.startsWith('## ')) return ['h2', first.slice(3)];
  if (first.startsWith('> ')) return ['quote', lines.map(line => line.replace(/^> ?/, '')).join(' ')];
  if (first.startsWith('- ')) return ['ul', lines.map(line => markdownItem(line.slice(2)))];
  if (ORDERED.test(first)) return ['ol', lines.map(line => markdownItem(line.replace(ORDERED, '')))];
  if (lines.length === 1 && first.startsWith('::') && hasOwn(EMBEDS, first.slice(2))) return [first.slice(2)];
  return ['p', lines.join(' ')];
}

/**
 * A body written as Markdown text (data/articles/commercialIntelligenceArticles.js) as the blocks of `toDoc`: blocks are separated by
 * a blank line; "## " and "### " are headings, "> " lines a quote, lines of "1. " or "- " a numbered or bullet list whose
 * items may open with a **bold lead**, a line of "::name" (one of the embeds) a component, anything else a paragraph.
 * Inline: links `[text](path)`, `**bold**` and `*italic*`. Only the forms the bundled articles use.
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
    // `modified` (ISO date) only for an article that records one; the publication date is never replaced.
    date: { iso: a.iso, label: a.date[lang], ...(a.modified && { modified: a.modified }) },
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
