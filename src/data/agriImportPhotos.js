import dakota from '@/assets/agri-imports/south-dakota-corn-harvest.webp';
import indiana from '@/assets/agri-imports/indiana-soybean-harvest.webp';
import kernels from '@/assets/agri-imports/corn-kernels.webp';
import silo from '@/assets/agri-imports/iowa-grain-elevators.webp';
import soybeans from '@/assets/agri-imports/soybeans-loading.webp';
import virginia from '@/assets/agri-imports/virginia-corn-harvest.webp';
import { assetSrc } from '@/lib/utils';

// Reference photographs of U.S. farming, each with its author, source and licence: shown with them (the page's photo credits) and
// never as HMV's own farms, goods or suppliers. CC BY and CC BY-SA ask for the credit, the licence link and a note of changes.
const commons = file => `https://commons.wikimedia.org/wiki/File:${file}`;
const photo = (image, height, en, vi, author, licence, source, terms) => ({ src: assetSrc(image), width: 1000, height, alt: { en, vi }, author, licence, source: commons(source), terms: terms ?? `${commons(source)}#Licensing` });

export const importPhotos = {
  virginia: { ...photo(virginia, 649, 'Corn harvest in Virginia', 'Thu hoạch ngô tại Virginia', 'Lance Cheung · USDA', 'PD-US', 'Harvest_of_maize_in_the_United_States.jpg'), position: '72% 50%', place: { en: 'Virginia, United States', vi: 'Virginia, Hoa Kỳ' } },
  kernels: photo(kernels, 666, 'Yellow corn kernels', 'Ngô hạt vàng', 'Bill Carrier', 'CC BY 2.0', 'Kernels_of_Corn_(1510853478).jpg', 'https://creativecommons.org/licenses/by/2.0/'),
  soybeans: photo(soybeans, 667, 'Soybeans loaded for transport', 'Đậu nành sau thu hoạch, chuẩn bị vận chuyển', 'United Soybean Board · Curt Dennison', 'CC BY 2.0', 'Soybeans_Loaded_for_Transport_(10060224723).jpg', 'https://creativecommons.org/licenses/by/2.0/'),
  dakota: photo(dakota, 663, 'Corn harvest in South Dakota', 'Thu hoạch ngô tại South Dakota', 'Carl Young', 'CC BY-SA 4.0', 'South_Dakota_Farm_Corn_Harvest_Aerial_2.jpg', 'https://creativecommons.org/licenses/by-sa/4.0/'),
  indiana: photo(indiana, 667, 'Soybean harvest in Indiana', 'Thu hoạch đậu nành tại Indiana', 'Brandon O’Connor · USDA NRCS', 'PD-US', 'Mike_Starkey_Soybean_Harvest_Agriculture_in_the_United_States.jpg'),
  silo: photo(silo, 562, 'Grain elevators in Iowa', 'Kho ngũ cốc tại Iowa', 'Lacey Niceswanger', 'CC BY-SA 3.0', 'Grain_elevators_of_Somers,_Iowa_rise_from_a_field_at_sunset.jpg', 'https://creativecommons.org/licenses/by-sa/3.0/'),
};
