// The photograph of each brand (menu, cards, landing page), all supplied by HMV and already public on the site. The text
// alternative says what is seen, never whose place it is: the farm, the yard, the hall and the warehouse are not HMV's own.
// `position`: the crop's focus. Sizes are the files' own.
import farm from '@/assets/fruitFarm.webp';
import factory from '@/assets/factory-visit.webp';
import pallet from '@/assets/pack1.webp';
import depot from '@/assets/logistic/logis3.webp';
import { assetSrc } from '@/lib/utils';
import { t } from './copy.js';

export const brandMedia = {
  'agri-trade': { src: assetSrc(farm), width: 1280, height: 960, position: '50% 30%', alt: t('Passion fruit on the vine at a growing area in Vietnam', 'Chanh dây trên giàn tại một vùng trồng ở Việt Nam') },
  'border-trade': { src: assetSrc(depot), width: 1280, height: 1280, position: '60% 32%', alt: t('A handler lifting a blue container in a depot yard', 'Xe nâng đang cẩu một container xanh tại bãi') },
  sourcing: { src: assetSrc(factory), width: 960, height: 1280, position: '50% 24%', alt: t('Four people in high-visibility vests visiting a factory hall', 'Bốn người mặc áo phản quang tham quan một nhà xưởng') },
  'commerce-network': { src: assetSrc(pallet), width: 2560, height: 1920, position: '35% 60%', alt: t('A wrapped pallet of cartons on a pallet jack', 'Kiện thùng carton bọc màng trên xe nâng tay') },
};
