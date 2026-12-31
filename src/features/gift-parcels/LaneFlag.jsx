import auFlag from 'flag-icons/flags/4x3/au.svg';
import caFlag from 'flag-icons/flags/4x3/ca.svg';
import usFlag from 'flag-icons/flags/4x3/us.svg';
import { assetSrc, cn } from '@/lib/utils';

const FLAGS = { US: usFlag, AU: auFlag, CA: caFlag };

/** The destination's flag, beside its name: decorative. */
export function LaneFlag({ id, className }) {
  return <img src={assetSrc(FLAGS[id])} alt="" width="32" height="24" className={cn('h-auto shrink-0 rounded-[3px] ring-1 ring-black/10', className)} />;
}
