// Reference photographs of U.S. farming, each with its author, source and licence: shown with them (the page's photo credits) and
// never as HMV's own farms, goods or suppliers. CC BY and CC BY-SA ask for the credit, the licence link and a note of changes.
// The files wait for HMV's approval in public/media: a build shows those it has, each with its credit (next/media.ts).
const commons = file => `https://commons.wikimedia.org/wiki/File:${file}`;
/** `credit`: the author, the licence, the file on Wikimedia Commons and, when the licence has a text of its own, its address. */
const photo = (file, width, height, alt, { source, terms = `${commons(source)}#Licensing`, ...credit }) => ({ src: `/media/agri-imports/${file}.webp`, width, height, alt, ...credit, source: commons(source), terms });

export const importPhotos = {
  virginia: { ...photo('virginia-corn-harvest', 2560, 1662, { en: 'Corn harvest in Virginia', vi: 'Thu hoạch ngô tại Virginia' }, { author: 'Lance Cheung · USDA', licence: 'PD-US', source: 'Harvest_of_maize_in_the_United_States.jpg' }), position: '72% 50%', place: { en: 'Virginia, United States', vi: 'Virginia, Hoa Kỳ' } },
  kernels: photo('corn-kernels', 1600, 1067, { en: 'Yellow corn kernels', vi: 'Ngô hạt vàng' }, { author: 'Bill Carrier', licence: 'CC BY 2.0', source: 'Kernels_of_Corn_(1510853478).jpg', terms: 'https://creativecommons.org/licenses/by/2.0/' }),
  soybeans: photo('soybeans-loading', 1600, 1067, { en: 'Soybeans loaded for transport', vi: 'Đậu nành sau thu hoạch, chuẩn bị vận chuyển' }, { author: 'United Soybean Board · Curt Dennison', licence: 'CC BY 2.0', source: 'Soybeans_Loaded_for_Transport_(10060224723).jpg', terms: 'https://creativecommons.org/licenses/by/2.0/' }),
  dakota: photo('south-dakota-corn-harvest', 1600, 1060, { en: 'Corn harvest in South Dakota', vi: 'Thu hoạch ngô tại South Dakota' }, { author: 'Carl Young', licence: 'CC BY-SA 4.0', source: 'South_Dakota_Farm_Corn_Harvest_Aerial_2.jpg', terms: 'https://creativecommons.org/licenses/by-sa/4.0/' }),
  indiana: photo('indiana-soybean-harvest', 1600, 1067, { en: 'Soybean harvest in Indiana', vi: 'Thu hoạch đậu nành tại Indiana' }, { author: 'Brandon O’Connor · USDA NRCS', licence: 'PD-US', source: 'Mike_Starkey_Soybean_Harvest_Agriculture_in_the_United_States.jpg' }),
  silo: photo('iowa-grain-elevators', 1600, 900, { en: 'Grain elevators in Iowa', vi: 'Kho ngũ cốc tại Iowa' }, { author: 'Lacey Niceswanger', licence: 'CC BY-SA 3.0', source: 'Grain_elevators_of_Somers,_Iowa_rise_from_a_field_at_sunset.jpg', terms: 'https://creativecommons.org/licenses/by-sa/3.0/' }),
};
