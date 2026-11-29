import { cassavaChina } from '@/data/cassavaChina';
import { CassavaProcurementPage } from './CassavaProcurement';

// The Simplified Chinese dried cassava chips page (data/cassavaChina.js), for industrial buyers: the procurement page,
// the hero with the network figures and the Intertek reference, and the China market module after the supply network.
export function CassavaChinaView() {
  return <CassavaProcurementPage content={cassavaChina} locale="zh-CN" source="zh" market={cassavaChina.market} />;
}
