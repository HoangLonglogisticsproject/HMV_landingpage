// @ts-check
import { test, expect } from '../support/e2e.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

/**
 * The build output (.next) neither references the private originals' folder nor contains one of their files: nothing imports
 * from `src/assets/passion-fruit/private-sources/` (unit test: tests/unit/data/passion-fruit/passionFruitPages.test.js), and a bundler only emits
 * what is imported. Reads this machine's build, like the other `.local-build.spec.js` files; on a machine that holds the originals
 * it also compares content, so a renamed copy is found too.
 */
const ROOT = path.resolve(import.meta.dirname, '../..');
const walk = dir => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => path.join(e.parentPath, e.name));
const sha = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');

test('the Next.js build output holds no private source file and no path into the private folder', () => {
  const privateHashes = new Set();
  for (const dir of ['src/assets/passion-fruit/private-sources', 'specs/references']) {
    if (fs.existsSync(path.join(ROOT, dir))) for (const file of walk(path.join(ROOT, dir))) privateHashes.add(sha(file));
  }
  const built = walk(path.join(ROOT, '.next')).filter(file => !/[\\/]cache[\\/]/.test(file));
  expect(built.length).toBeGreaterThan(100);
  const found = [];
  for (const file of built) {
    const { size } = fs.statSync(file);
    if (privateHashes.size && (/\.(png|jpe?g|webp|avif|gif)$/i.test(file) || size > 100_000) && privateHashes.has(sha(file))) found.push(`content: ${path.relative(ROOT, file)}`);
    if (/\.(js|json|html|rsc|map|css|txt|body|meta)$/i.test(file) && fs.readFileSync(file, 'utf8').includes('passion-fruit/private-sources/')) found.push(`path: ${path.relative(ROOT, file)}`);
  }
  expect(found).toEqual([]);
});
