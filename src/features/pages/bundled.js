// Bundled website page copy in the shape the CMS public pages API serves. Pure: used by the Next.js routes.
import { about, aboutSeo } from '@/data/company/about';

const BUNDLED = { about: { content: about, seo: aboutSeo } };

export function bundledPage(key, lang) {
  const { content, seo } = BUNDLED[key];
  return { status: 'ready', page: { content: content[lang], seo: seo[lang] } };
}
