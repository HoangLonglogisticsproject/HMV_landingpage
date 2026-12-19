// Bundled website page copy in the shape the CMS public pages API serves. Pure: used by the Next.js routes.
import { about } from '@/data/company/about';

const BUNDLED = { about };

export function bundledPage(key, lang) {
  const content = BUNDLED[key][lang];
  return { status: 'ready', page: { content, seo: { title: content.hero.title, description: content.hero.lead } } };
}
