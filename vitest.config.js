import path from 'node:path';
import { defineConfig } from 'vitest/config';

// Unit tests (`npm test`, Vitest). Vitest is a test runner, not a second website: it runs on Vite's transform pipeline, which is
// why `vite` stays in devDependencies (a peer of vitest). The site itself is Next.js only.
//
// The three ports shared components import (`@/lib/navigation`, `@/lib/image`, `@/lib/inquiry`) resolve to their Next.js
// implementations, as in tsconfig.json `paths`, except the image port: tests/support/image.jsx is `next/image` without the optimizer. Node environment by default; React component and hook tests opt into
// jsdom with a `// @vitest-environment jsdom` comment.
const src = relative => path.resolve(import.meta.dirname, 'src', relative);

// A static image import in Next.js is `{ src, width, height }` (what `next/image` expects); Vitest would hand back a bare URL.
// This gives tests the same shape, with a placeholder size: no test measures an image, and the real files are checked by the
// Playwright image suites (tests/next/images.desktop.spec.js) and `scripts/check-protected-assets.js`.
const IMAGE = /\.(webp|png|jpe?g|avif|gif|svg)$/i;
const staticImages = {
  name: 'static-image-imports',
  enforce: 'pre',
  load(id) {
    const file = id.split('?')[0];
    if (!IMAGE.test(file)) return null;
    const url = `/${path.relative(import.meta.dirname, file).replaceAll('\\', '/')}`;
    return `export default ${JSON.stringify({ src: url, width: 1, height: 1 })};`;
  },
};

// `lucide-react` is a barrel of some 1,700 files, and every worker that renders a component would open them all: on a fresh install that took
// longer than the time a test may wait (the Trade Desk suites). Bundled once before the run instead, with the site's own React.
const ICONS = { enabled: true, include: ['lucide-react'], exclude: ['react'] };

export default defineConfig({
  plugins: [staticImages],
  // The JSX runtime of Next.js: components do not import React.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: /^@\/lib\/navigation$/, replacement: src('next/navigation.jsx') },
      { find: /^@\/lib\/image$/, replacement: path.resolve(import.meta.dirname, 'tests/support/image.jsx') },
      { find: /^@\/lib\/inquiry$/, replacement: src('next/inquiry-client.js') },
      { find: '@', replacement: src('') },
    ],
  },
  test: {
    include: ['tests/unit/**/*.test.{js,jsx}', 'tests/scripts/**/*.test.js'],
    deps: { optimizer: { client: ICONS, ssr: ICONS } },
    setupFiles: ['tests/support/dom.js'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,jsx,ts,tsx}', 'app/**/*.{ts,tsx}'],
      // Type declarations have no runtime code, and SonarQube does not index them: an LCOV entry for one is a path
      // it cannot resolve.
      exclude: ['**/*.d.ts'],
      reporter: ['text-summary', 'lcovonly'],
    },
  },
});
