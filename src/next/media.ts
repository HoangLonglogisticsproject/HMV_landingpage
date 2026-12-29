/**
 * Whether this build has every one of `files` in public/media ('gifts/x.webp'; next.config.ts lists them). A prepared page's
 * photographs wait there, untracked, for HMV's approval (scripts/approved-assets.json): a clean checkout builds without them and
 * the page is laid out without a photograph, never with another one in its place.
 */
export const hasMedia = (files: string[]) => {
  const held = (process.env.HMV_MEDIA ?? '').split(',');
  return files.every(file => held.includes(file));
};
