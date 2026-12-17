import { test } from 'vitest';
import assert from 'node:assert/strict';
import { findViolations } from '../../scripts/check-boundaries.js';

// A minimal tree with one file per layer. Each test adds the file under test and checks the violations.
const TREE = {
  'src/lib/utils.js': 'export const cn = () => {};',
  'src/i18n/routes.js': 'export const LOCALES = [];',
  'src/views/home/HomeView.jsx': 'export function HomeView() {}',
  'src/next/navigation.jsx': "export { default as Link } from 'next/link';",
  'src/next/seo.ts': "import type { Metadata } from 'next';",
  'src/next/cms.ts': "import 'server-only';\nconst origin = process.env.CMS_API_ORIGIN;",
  'app/(en)/(site)/page.tsx': "import { HomeView } from '@/views/home/HomeView';",
  'proxy.ts': "import { NextResponse } from 'next/server';",
};
const check = (file, code) => findViolations(new Map([...Object.entries(TREE), [file, code]])).filter(v => v.startsWith(file));

const SHARED = 'src/views/about/AboutView.jsx';
const NEXT = 'app/(en)/(site)/about/page.tsx';

test('the repository fixture itself has no violations', () => {
  assert.deepEqual(findViolations(new Map(Object.entries(TREE))), []);
});

test('pass: shared → shared through every import form in use, and the three ports', () => {
  const forms = [
    "import { cn } from '@/lib/utils';",
    "import { cn } from '../../lib/utils.js';",
    "import { HomeView } from '../home/HomeView';",
    "export { cn } from '@/lib/utils';",
    "export * from '@/i18n/routes';",
    "import '@/lib/utils';",
    "const m = await import('@/lib/utils');",
    "import {\n  cn,\n} from '@/lib/utils';",
    "import type { X } from '@/lib/utils';",
    // The ports are the only framework-dependent paths shared code may name.
    "import { Link } from '@/lib/navigation';",
    "import Image from '@/lib/image';",
    "import { sendInquiry } from '@/lib/inquiry';",
  ];
  for (const code of forms) assert.deepEqual(check(SHARED, code), [], code);
});

test('pass: next → shared and next, with its framework packages, env and fetch', () => {
  const code = [
    "import 'server-only';",
    "import { HomeView } from '@/views/home/HomeView';",
    "import { pageMetadata } from '@/next/seo';",
    "import { notFound } from 'next/navigation';",
    'const origin = process.env.CMS_API_ORIGIN;',
    'await fetch(origin);',
  ].join('\n');
  assert.deepEqual(check(NEXT, code), []);
});

test('fail: shared → next, including the port implementation and the server transport', () => {
  for (const code of [
    "import { pageMetadata } from '@/next/seo';",
    "import { Link } from '@/next/navigation';",
    "import { cmsGet } from '@/next/cms';",
    "export * from '../../next/seo';",
    "const m = import('@/next/cms');",
  ]) assert.equal(check(SHARED, code).length, 1, code);
});

test('fail: a Next.js or server-only package in shared code', () => {
  for (const code of ["import Link from 'next/link';", "import { useRouter } from 'next/navigation';", "import 'server-only';", "import { headers } from 'next/headers';"]) {
    assert.equal(check(SHARED, code).length, 1, code);
  }
});

test('fail: shared code calls fetch or reads the environment (a secret must stay in the next layer)', () => {
  assert.deepEqual(check(SHARED, 'await fetch(url);'), [`${SHARED}: shared code calls fetch`]);
  assert.deepEqual(check(SHARED, 'const o = process.env.CMS_API_ORIGIN;'), [`${SHARED}: shared code reads the environment`]);
  assert.deepEqual(check(SHARED, 'const o = process.env.INQUIRY_WEBHOOK_URL;'), [`${SHARED}: shared code reads the environment`]);
});

test('fail: a unit test or fixture left in src/ or scripts/ (Vitest collects tests/ only, so it would never run)', () => {
  for (const file of ['src/lib/utils.test.js', 'src/views/home/HomeView.test.jsx', 'src/features/articles/fixtures/cms-article.json', 'scripts/check-css-entry.test.js']) {
    assert.deepEqual(check(file, ''), [`${file}: unit tests and fixtures live in tests/ (tests/unit mirrors src/)`], file);
  }
});

test('pass: tests, fixtures and doubles under tests/, including tests/scripts/ (whose path also contains "scripts/")', () => {
  for (const file of ['tests/scripts/check-boundaries.test.js', 'tests/unit/lib/own.test.js', 'tests/fixtures/articles/cms-article.json', 'tests/support/TestRouter.jsx']) {
    assert.deepEqual(check(file, ''), [], file);
  }
});

test('fail: the retired Vite frontend does not come back, in either layer', () => {
  for (const file of [SHARED, NEXT]) {
    for (const code of [
      "import { Link } from 'react-router-dom';",
      "import { Helmet } from 'react-helmet-async';",
      "import react from '@vitejs/plugin-react';",
      "import tailwindcss from '@tailwindcss/vite';",
      "import { defineConfig } from 'vite';",
      'const on = import.meta.env.VITE_CMS_CONTENT;',
    ]) assert.ok(check(file, code).length >= 1, `${file}: ${code}`);
  }
});
