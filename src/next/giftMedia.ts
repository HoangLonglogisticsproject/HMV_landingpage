import { hasMedia } from './media';

/**
 * The pictures of the gift service: the season's (a red áo dài with apricot blossom) and the year's. Illustrations, and labelled as such
 * wherever they are shown: never a customer's parcel or a delivery.
 */
const PHOTOS = {
  tet: { file: 'gifts/ao-dai-gift-box.webp', width: 1536, height: 1024, position: '62% 50%' },
  regular: { file: 'gifts/parcel.webp', width: 1536, height: 1024, position: '62% 50%' },
};
/** The one to show now, or null while this build has not got it: the page is then laid out without a photograph. */
export const giftPhoto = (season: boolean) => {
  const { file, ...photo } = PHOTOS[season ? 'tet' : 'regular'];
  return hasMedia([file]) ? { src: `/media/${file}`, ...photo } : null;
};
