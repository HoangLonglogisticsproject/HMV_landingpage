import { MarketShares } from '@/features/cassava-market/MarketShares';
import { own } from '@/lib/own';
import { QuotationExample } from './QuotationExample';
import { ResourceDownload } from './ResourceDownload';
import { RichText } from './RichText';

// The components a bundled article's body can embed, by the node type that marks their place (features/articles/bundled.js
// `EMBEDS`): the China cassava chips share table, the hypothetical quotation comparison and the supplier quotation
// checklist's download card. CMS content has none of these nodes (the CMS cannot produce them).
const EMBEDS = { marketShares: MarketShares, quotationExample: QuotationExample, resourceDownload: ResourceDownload };

// The body as runs of rich text and embeds, in order; the key is where the part starts in the body.
function parts(blocks) {
  const out = [{ key: 'text-0', nodes: [] }];
  blocks.forEach((node, at) => {
    const Embed = own(EMBEDS, node.type);
    if (Embed) out.push({ key: `embed-${at}`, Embed }, { key: `text-${at + 1}`, nodes: [] });
    else out.at(-1).nodes.push(node);
  });
  return out.filter(part => part.Embed || part.nodes.length);
}

/**
 * An article body with each component where its block stands, between the text before it and after it. A body without an
 * embed renders as it is, so CMS content is unaffected.
 */
export function ArticleBody({ doc, lang }) {
  // `doc` is null when a CMS article has no body: nothing to render.
  const blocks = doc?.content ?? [];
  return parts(blocks).map(({ key, nodes, Embed }) => (Embed ? <Embed key={key} lang={lang} /> : <RichText key={key} doc={{ ...doc, content: nodes }} />));
}
