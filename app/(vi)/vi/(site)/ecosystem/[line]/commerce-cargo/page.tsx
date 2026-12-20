import { notFound } from 'next/navigation';
import { linePath } from '@/data/ecosystem/architecture';
import { pageMetadata } from '@/next/seo';
import { CommerceCargoView } from '@/views/ecosystem/CommerceCargoView';
import { lineMeta } from '@/views/meta';

type Props = Readonly<{ params: Promise<{ line: string }> }>;

// Commerce Cargo is a program of HMV Supply Chain: under that line only.
export const dynamicParams = false;
export const generateStaticParams = () => [{ line: 'supply-chain' }];

export const metadata = pageMetadata({ lang: 'vi', path: linePath('commerce-cargo'), ...lineMeta('vi', 'commerce-cargo') });

export default async function Page({ params }: Props) {
  if ((await params).line !== 'supply-chain') notFound();
  return <CommerceCargoView lang="vi" />;
}
