// Test double of the image port `@/lib/image` (vitest.config.js): the real `next/image`, with the image optimizer switched off.
// In the app the optimizer rewrites `src` to `/_next/image?url=...&w=...`, an endpoint a unit test does not have; with
// `unoptimized` the component keeps its other behaviour (lazy loading unless asked otherwise, intrinsic size of a static import,
// `alt`, `sizes`) and the element carries the file the view asked for. The optimizer itself is checked in the browser
// (tests/next/images.desktop.spec.js).
import NextImage from 'next/image';

export default function Image(props) {
  return <NextImage {...props} unoptimized />;
}
