import { cassavaChina } from '@/data/cassava/cassavaChina';
import { pageMetadata } from '@/next/seo';
import { CassavaChinaView } from '@/views/products/cassava/CassavaChinaView';

// The dried cassava chips page in Simplified Chinese: one hreflang set with its EN, VI and Korean versions.
export const metadata = pageMetadata({ lang: 'zh-CN', path: '/products/dried-cassava-chips', ...cassavaChina.seo });

export default function Page() {
  return <CassavaChinaView />;
}
