import { hasMedia } from './media';

/**
 * The pictures of the gift service: the season's (red ribbon, lucky envelopes, apricot blossom) and the year's. Drawn for HMV, illustrations and labelled as such
 * wherever they are shown: never a customer's parcel or a delivery.
 */
const PHOTOS = {
  tet: { file: 'gifts/tet-parcel.webp', width: 2560, height: 1707, position: '62% 50%' },
  regular: { file: 'gifts/parcel.webp', width: 2560, height: 1707, position: '62% 50%' },
};
/** The one to show now, or null while this build has not got it: the page is then laid out without a photograph. */
export const giftPhoto = (season: boolean) => {
  const { file, ...photo } = PHOTOS[season ? 'tet' : 'regular'];
  return hasMedia([file]) ? { src: `/media/${file}`, ...photo } : null;
};
