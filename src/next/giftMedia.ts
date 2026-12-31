import { hasMedia } from './media';

/**
 * The pictures of the gift service: the season's (a mother and daughter pack a gift, supplied by the owner, made with AI) and the year's (drawn for HMV).
 * Illustrations, and labelled as such wherever they are shown: never a customer, a customer's parcel or a delivery.
 */
const PHOTOS = {
  tet: { file: 'gifts/tet-family.webp', width: 1536, height: 1024, position: '70% 8%' },
  regular: { file: 'gifts/parcel.webp', width: 2560, height: 1707, position: '62% 50%' },
};
/** The one to show now, or null while this build has not got it: the page is then laid out without a photograph. */
export const giftPhoto = (season: boolean) => {
  const { file, ...photo } = PHOTOS[season ? 'tet' : 'regular'];
  return hasMedia([file]) ? { src: `/media/${file}`, ...photo } : null;
};
