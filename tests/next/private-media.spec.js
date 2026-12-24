// @ts-check
import { test, expect } from '../support/e2e.js';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { PUBLIC_DOCUMENT } from '../../scripts/check-protected-assets.js';

/**
 * Private media is not served. The originals (src/assets/passion-fruit/private-sources/), the design references
 * (specs/references/), internal documents and unfinished downloads are not under `public/`, are never imported by the site, and
 * Next.js serves only `public/`, the build output and what routes return. This replaces the retired Vite dev server's
 * `server.fs.deny`: the same direct requests, in every URL form, against the Next.js server (dev and production behave alike).
 * A 404 (or any 4xx) is the expected answer; on a workstation that holds the files, the response must also not be their bytes.
 */
const ROOT = path.resolve(import.meta.dirname, '../..');
const PRIVATE = [
  '/src/assets/passion-fruit/private-sources/v2-media/foodservice-hero.png',
  '/src/assets/passion-fruit/private-sources/v2-media/signature-drinks.png',
  '/src/assets/passion-fruit/private-sources/farming/%E1%BA%A3nh%20v%C3%B9ng%20tr%E1%BB%93ng.jpg',
  '/src/assets/passion-fruit/private-sources/product/chanh%20day%202.png',
  '/src/assets/Passion-Fruit/PRIVATE-SOURCES/v2-media/foodservice-hero.png',
  '/private-sources/v2-media/foodservice-hero.png',
  '/specs/references/passion-fruit-foodservice-v2.png',
  '/specs/references/passion-fruit-retail-final.png',
  '/specs/HMV_Passion_Fruit_Luxury_V2_Updated.md',
  '/docs/architecture/PASSION_FRUIT.md',
  '/scripts/approved-assets.json',
  '/package.json',
  '/next.config.ts',
  '/.env',
  '/.git/config',
  '/src/assets/passion-fruit/production/foodservice/Unconfirmed%20123.crdownload',
  '/public/../specs/references/passion-fruit-foodservice-v2.png',
  '/%2e%2e/%2e%2e/specs/references/passion-fruit-foodservice-v2.png',
  '/_next/static/..%2f..%2fspecs/references/passion-fruit-foodservice-v2.png',
  // The image optimizer fetches a URL on the site's own behalf: it must not reach the originals either.
  '/_next/image?url=%2Fsrc%2Fassets%2Fpassion-fruit%2Fprivate-sources%2Fv2-media%2Fsignature-drinks.png&w=640&q=75',
  '/_next/image?url=%2Fspecs%2Freferences%2Fpassion-fruit-foodservice-v2.png&w=640&q=75',
];

const sha = buffer => crypto.createHash('sha256').update(buffer).digest('hex');
/** Content hashes of the private files this machine holds (none in CI): a response with one of them is a leak, whatever its status. */
function localPrivateHashes() {
  const hashes = new Set();
  for (const dir of ['src/assets/passion-fruit/private-sources', 'specs/references']) {
    const base = path.join(ROOT, dir);
    if (!fs.existsSync(base)) continue;
    for (const file of fs.readdirSync(base, { recursive: true, withFileTypes: true })) {
      if (file.isFile()) hashes.add(sha(fs.readFileSync(path.join(file.parentPath, file.name))));
    }
  }
  return hashes;
}

test('direct requests for private media, documents and downloads are refused, and never answer with the file', async ({ request }) => {
  const held = localPrivateHashes();
  for (const url of PRIVATE) {
    const response = await request.get(url, { failOnStatusCodeError: false, maxRedirects: 0 });
    expect(response.status(), url).toBeGreaterThanOrEqual(400);
    expect(response.headers()['content-type'] ?? '', url).not.toMatch(/^image\/(png|jpeg|webp)|application\/(json|pdf)|text\/markdown/);
    expect(held.has(sha(await response.body())), `${url} returned a private file`).toBe(false);
  }
});

/** The Git blob id of a file's content, as the protected-assets guard's manifest records it. */
const blobId = buffer => crypto.createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${buffer.length}\0`), buffer])).digest('hex');

test('the public folder holds no private media, document or unfinished download', () => {
  const files = fs.readdirSync(path.join(ROOT, 'public'), { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => ({ name: f.name, file: path.relative(ROOT, path.join(f.parentPath, f.name)).split(path.sep).join('/') }));
  expect(files.length).toBeGreaterThan(0);
  const approved = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/approved-assets.json'), 'utf8')).assets;
  for (const { name, file } of files) {
    // The one exception, authorized by the owner: the site's own checklist, at exactly that path (case included), and only with
    // the content approved in the manifest. Every other workbook or document, anywhere in public/, still fails.
    if (file === PUBLIC_DOCUMENT) {
      expect(blobId(fs.readFileSync(path.join(ROOT, file))), `${file} is not the approved content`).toBe(approved[PUBLIC_DOCUMENT]);
      continue;
    }
    expect(name, name).not.toMatch(/private|reference|supplier|\.(crdownload|part|download|pdf|docx?|xlsx?|csv|zip|psd|fig)$/i);
  }
});
