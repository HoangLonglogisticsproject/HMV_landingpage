import auFlag from 'flag-icons/flags/4x3/au.svg';
import caFlag from 'flag-icons/flags/4x3/ca.svg';
import deFlag from 'flag-icons/flags/4x3/de.svg';
import frFlag from 'flag-icons/flags/4x3/fr.svg';
import gbFlag from 'flag-icons/flags/4x3/gb.svg';
import jpFlag from 'flag-icons/flags/4x3/jp.svg';
import krFlag from 'flag-icons/flags/4x3/kr.svg';
import sgFlag from 'flag-icons/flags/4x3/sg.svg';
import usFlag from 'flag-icons/flags/4x3/us.svg';
import vnFlag from 'flag-icons/flags/4x3/vn.svg';
import { assetSrc, cn } from '@/lib/utils';

const FLAGS = { US: usFlag, GB: gbFlag, AU: auFlag, CA: caFlag, KR: krFlag, JP: jpFlag, SG: sgFlag, DE: deFlag, FR: frFlag, VN: vnFlag };

/** The flag of a featured destination (destinations.js FEATURED), or Vietnam's, beside its name: decorative. */
export function LaneFlag({ id, className }) {
  return <img src={assetSrc(FLAGS[id])} alt="" width="32" height="24" className={cn('h-auto shrink-0 rounded-[3px] ring-1 ring-black/10', className)} />;
}
