import type { ComponentType } from 'react';
import { notFound } from 'next/navigation';
import { CORRIDOR_IDS, LINE_IDS, corridorPath, linePath } from '@/data/ecosystem/architecture';
import { CorridorView } from '@/views/corridors/CorridorView';
import { BusinessLineView } from '@/views/ecosystem/BusinessLineView';
import { CommerceCargoView } from '@/views/ecosystem/CommerceCargoView';
import { corridorMeta, lineMeta } from '@/views/meta';
import { pageMetadata, type Lang } from './seo';

type Props = Readonly<{ params: Promise<Record<string, string>> }>;

/**
 * The route module of a page per business line or per corridor, in `lang`: its static params, metadata and page. Only the
 * listed ids exist (the route file sets `dynamicParams = false`); any other name is the global 404.
 */
function idRoute(lang: Lang, key: string, ids: string[], path: (id: string) => string,
  meta: (lang: Lang, id: string) => { title: string; description: string }, View: ComponentType<{ lang: Lang; id: string }>) {
  const idAt = async ({ params }: Props) => {
    const id = (await params)[key];
    return ids.includes(id) ? id : notFound();
  };
  return {
    generateStaticParams: () => ids.map(id => ({ [key]: id })),
    generateMetadata: async (props: Props) => {
      const id = await idAt(props);
      return pageMetadata({ lang, path: path(id), ...meta(lang, id) });
    },
    Page: async (props: Props) => <View lang={lang} id={await idAt(props)} />,
  };
}

export const lineRoute = (lang: Lang) => idRoute(lang, 'line', LINE_IDS, linePath, lineMeta, BusinessLineView);
export const corridorRoute = (lang: Lang) => idRoute(lang, 'corridor', CORRIDOR_IDS, corridorPath, corridorMeta, CorridorView);

/** Commerce Cargo, a program of HMV Supply Chain: under that line only; any other line is the 404. */
export const commerceCargoRoute = (lang: Lang) => ({
  generateStaticParams: () => [{ line: 'supply-chain' }],
  metadata: pageMetadata({ lang, path: linePath('commerce-cargo'), ...lineMeta(lang, 'commerce-cargo') }),
  Page: async ({ params }: Props) => {
    if ((await params).line !== 'supply-chain') notFound();
    return <CommerceCargoView lang={lang} />;
  },
});
