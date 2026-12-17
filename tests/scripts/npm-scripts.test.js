import { test } from 'vitest';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const pkg = JSON.parse(read('package.json'));
const { scripts } = pkg;

test('Next.js is the one application: dev, build and start run it on the established port 4175', () => {
  assert.equal(scripts.dev, 'next dev -p 4175');
  assert.equal(scripts.build, 'next build');
  assert.equal(scripts.start, 'next start -p 4175');
  assert.equal(JSON.parse(read('vercel.json')).framework, 'nextjs');
  assert.equal(JSON.parse(read('vercel.json')).buildCommand, 'npm run build');
});

test('the retired Vite frontend leaves no script, no config and no dependency; Vitest keeps the vite peer it needs', () => {
  for (const [name, command] of Object.entries(scripts)) {
    assert.ok(!/^(vite|next):/.test(name), `${name} is a retired alias`);
    assert.ok(!/\bvite\b/.test(command), `${name} runs Vite: ${command}`);
  }
  for (const file of ['vite.config.js', 'index.html', 'src/main.jsx', 'src/app/App.jsx', 'playwright.cms.config.js']) assert.ok(!existsSync(path.join(root, file)), `${file} is back`);
  const all = { ...pkg.dependencies, ...pkg.devDependencies };
  for (const name of ['react-router-dom', 'react-helmet-async', '@vitejs/plugin-react', '@tailwindcss/vite']) assert.ok(!(name in all), `${name} is back`);
  // `vite` is a peer dependency of vitest (vitest.config.js): a test runner's engine, not the site's build.
  assert.ok(pkg.devDependencies.vite && pkg.devDependencies.vitest);
  assert.ok(existsSync(path.join(root, 'vitest.config.js')));
});

test('no script calls itself, directly or through another script, and every npm run target exists', () => {
  const calls = command => [...command.matchAll(/npm run ([\w:-]+)/g)].map(m => m[1]);
  for (const [name, command] of Object.entries(scripts)) {
    for (const target of calls(command)) assert.ok(Object.hasOwn(scripts, target), `${name} -> ${target} does not exist`);
  }
  const reaches = (from, seen = new Set()) => {
    for (const target of calls(scripts[from])) {
      if (seen.has(target)) continue;
      seen.add(target);
      reaches(target, seen);
    }
    return seen;
  };
  for (const name of Object.keys(scripts)) assert.ok(!reaches(name).has(name), `${name} reaches itself`);
});

test('the end-to-end commands build Next.js (without the commercial channels) and run the Next.js Playwright configurations, all of which exist', () => {
  assert.match(scripts['test:e2e'], /^node scripts\/build-for-e2e\.mjs && playwright test -c playwright\.next\.config\.js$/);
  assert.match(scripts['test:e2e:cms'], /playwright\.next-cms\.config\.js.*playwright\.next-cms-stale\.config\.js/);
  assert.match(scripts['test:visual'], /^node scripts\/build-for-e2e\.mjs && playwright test -c playwright\.next-visual\.config\.js$/);
  // Only the test builds clear the channels: the production build is the plain `next build`.
  assert.equal(scripts.build, 'next build');
  assert.ok(existsSync(path.join(root, 'scripts/build-for-e2e.mjs')));
  for (const file of ['playwright.config.js', 'playwright.base.js', 'playwright.next.config.js', 'playwright.next-cms.config.js', 'playwright.next-cms-stale.config.js', 'playwright.next-visual.config.js'])
    assert.ok(existsSync(path.join(root, file)), file);
  // The default configuration is the Next.js suite, so `npx playwright test` needs no flag.
  assert.match(read('playwright.config.js'), /from '\.\/playwright\.next\.config\.js'/);
});
