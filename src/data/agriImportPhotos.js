// Reference photographs of U.S. farming, each with its author, source and licence: shown with them (the page's photo credits) and
// never as HMV's own farms, goods or suppliers. CC BY and CC BY-SA ask for the credit, the licence link and a note of changes.
// The files wait for HMV's approval in public/media: a build without them (next/media.ts) shows no photograph and no credit.
const commons = file => `https://commons.wikimedia.org/wiki/File:${file}`;
const photo = (file, width, height, en, vi, author, licence, source, terms) => ({ src: `/media/agri-imports/${file}.webp`, width, height, alt: { en, vi }, author, licence, source: commons(source), terms: terms ?? `${commons(source)}#Licensing` });

export const importPhotos = {
  virginia: { ...photo('virginia-corn-harvest', 2560, 1662, 'Corn harvest in Virginia', 'Thu hoạch ngô tại Virginia', 'Lance Cheung · USDA', 'PD-US', 'Harvest_of_maize_in_the_United_States.jpg'), position: '72% 50%', place: { en: 'Virginia, United States', vi: 'Virginia, Hoa Kỳ' } },
  kernels: photo('corn-kernels', 1600, 1067, 'Yellow corn kernels', 'Ngô hạt vàng', 'Bill Carrier', 'CC BY 2.0', 'Kernels_of_Corn_(1510853478).jpg', 'https://creativecommons.org/licenses/by/2.0/'),
  soybeans: photo('soybeans-loading', 1600, 1067, 'Soybeans loaded for transport', 'Đậu nành sau thu hoạch, chuẩn bị vận chuyển', 'United Soybean Board · Curt Dennison', 'CC BY 2.0', 'Soybeans_Loaded_for_Transport_(10060224723).jpg', 'https://creativecommons.org/licenses/by/2.0/'),
  dakota: photo('south-dakota-corn-harvest', 1600, 1060, 'Corn harvest in South Dakota', 'Thu hoạch ngô tại South Dakota', 'Carl Young', 'CC BY-SA 4.0', 'South_Dakota_Farm_Corn_Harvest_Aerial_2.jpg', 'https://creativecommons.org/licenses/by-sa/4.0/'),
  indiana: photo('indiana-soybean-harvest', 1600, 1067, 'Soybean harvest in Indiana', 'Thu hoạch đậu nành tại Indiana', 'Brandon O’Connor · USDA NRCS', 'PD-US', 'Mike_Starkey_Soybean_Harvest_Agriculture_in_the_United_States.jpg'),
  silo: photo('iowa-grain-elevators', 1600, 900, 'Grain elevators in Iowa', 'Kho ngũ cốc tại Iowa', 'Lacey Niceswanger', 'CC BY-SA 3.0', 'Grain_elevators_of_Somers,_Iowa_rise_from_a_field_at_sunset.jpg', 'https://creativecommons.org/licenses/by-sa/3.0/'),
};

/** The files the page needs, in public/media. */
export const IMPORT_MEDIA = Object.values(importPhotos).map(({ src }) => src.replace('/media/', ''));
