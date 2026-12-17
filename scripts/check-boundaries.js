// Dependency direction between the two layers of the Next.js application (docs/architecture/NEXTJS_TARGET_ARCHITECTURE.md §2):
//   shared → shared · next → shared and next. Nothing else: shared code (views, components, data, features, i18n, lib) knows no
//   framework adapter, no server-only module and no secret.
// The `next` layer is the App Router (app/), the Next.js adapters and server code (src/next/: metadata, the CMS server
// transport, the inquiry API and its delivery adapters), proxy.ts and next.config.ts. A client component is shared code, so
// it cannot import what holds a credential: the origin of the CMS and the delivery endpoints are read in the next layer only.
// Shared code reaches navigation, images and the inquiry endpoint through the ports `@/lib/navigation`, `@/lib/image` and
// `@/lib/inquiry` (tsconfig.json `paths`), the one place a framework dependency of the UI is named.
// The legacy Vite frontend is retired: its APIs (React Router, react-helmet-async, `import.meta.env`) are refused everywhere.
// Unit tests, their fixtures and doubles live in tests/ (tests/unit mirrors src/), the one place Vitest collects them: one left
// in src/ or scripts/ would never run.
// Run by `npm run lint`; tested by tests/scripts/check-boundaries.test.js.
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const NEXT_LAYER = [/^app\//, /^src\/next\//, /^proxy\.ts$/, /^next\.config\.ts$/];
const NEXT_PACKAGE = /^(next|server-only)(\/|$)/;
const LEGACY_PACKAGE = /^(react-router|react-router-dom|react-helmet-async|vite|@vitejs\/.+|@tailwindcss\/vite)(\/|$)/;
const PORTS = new Set(['@/lib/navigation', '@/lib/image', '@/lib/inquiry']);
const EXTENSIONS = ['', '.js', '.jsx', '.ts', '.tsx', '/index.js', '/index.jsx'];
const MISPLACED_TEST = /^(src|scripts)\/(.+\.test\.[jt]sx?|(.+\/)?fixtures\/.+)$/;
// `import … from`, `import '…'`, `export … from`, `import('…')`
const IMPORT = /\b(?:from|import)\s*(?:\(\s*)?['"]([^'"\n]+)['"]/g;

const layerOf = file => (NEXT_LAYER.some(re => re.test(file)) ? 'next' : 'shared');

function resolve(files, from, specifier) {
  const base = specifier.startsWith('@/') ? `src/${specifier.slice(2)}` : path.posix.join(path.posix.dirname(from), specifier);
  return EXTENSIONS.map(ext => base + ext).find(file => files.has(file)) ?? base;
}

/** Violations in `files`: a Map of repository-relative path (forward slashes) → source code. */
export function findViolations(files) {
  const violations = [];
  for (const [file, code] of files) {
    if (MISPLACED_TEST.test(file)) {
      violations.push(`${file}: unit tests and fixtures live in tests/ (tests/unit mirrors src/)`);
      continue;
    }
    const layer = layerOf(file);
    // Shared code neither reads configuration nor does I/O: the next layer does, and passes data or a transport in.
    if (layer === 'shared' && /\bprocess\.env\b/.test(code)) violations.push(`${file}: shared code reads the environment`);
    if (layer === 'shared' && /\bfetch\(/.test(code)) violations.push(`${file}: shared code calls fetch`);
    if (/\bimport\.meta\.env\b/.test(code)) violations.push(`${file}: import.meta.env belongs to the retired Vite frontend`);
    for (const [, specifier] of code.matchAll(IMPORT)) {
      if (LEGACY_PACKAGE.test(specifier)) violations.push(`${file} → ${specifier} (the Vite frontend is retired)`);
      else if (layer === 'shared' && NEXT_PACKAGE.test(specifier)) violations.push(`${file} (shared) → ${specifier} (a Next.js package: use the port)`);
      else if (layer === 'shared' && !PORTS.has(specifier) && /^(\.|@\/)/.test(specifier) && layerOf(resolve(files, file, specifier)) === 'next') {
        violations.push(`${file} (shared) → ${specifier} (next layer)`);
      }
    }
  }
  return violations;
}

function* sources(root, dir) {
  for (const entry of readdirSync(path.join(root, dir), { withFileTypes: true })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) yield* sources(root, file);
    else if (/\.(js|jsx|ts|tsx)$/.test(entry.name) || MISPLACED_TEST.test(file)) yield file;
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = path.resolve(import.meta.dirname, '..');
  // scripts/ is not a layer: it is walked only for a misplaced test.
  const misplaced = [...sources(root, 'scripts')].filter(file => MISPLACED_TEST.test(file));
  const paths = [...sources(root, 'src'), ...sources(root, 'app'), ...misplaced, 'proxy.ts', 'next.config.ts'];
  const violations = findViolations(new Map(paths.map(file => [file, readFileSync(path.join(root, file), 'utf8')])));
  if (violations.length) {
    console.error(`Layer boundary violations (scripts/check-boundaries.js):\n  ${violations.join('\n  ')}`);
    process.exit(1);
  }
  console.log('Layer boundaries: OK');
}
