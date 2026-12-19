import { test } from 'vitest';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { PUBLIC_DOCUMENT } from '../../../../scripts/check-protected-assets.js';
import { supplierQuotationChecklist as resource } from '@/data/articles/resources.js';

const root = new URL('../../../../', import.meta.url);
const file = readFileSync(new URL(PUBLIC_DOCUMENT, root));

// The workbook the owner inspected and approved (PR #50). Changing it is a decision: review the new file as the first one was,
// then change this line, the blob id in scripts/approved-assets.json and the file together.
const APPROVED_SHA256 = '9caa001c9c0198ada173ea41af854c7cd9e2b8327b20f528785317c886fb1213';

test('the card links the one public document the protected-assets guard admits, by its path under public/', () => {
  assert.equal(resource.href, `/${PUBLIC_DOCUMENT.replace(/^public\//, '')}`);
  assert.equal(resource.fileName, PUBLIC_DOCUMENT.split('/').at(-1));
  assert.equal(resource.type, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  // A root-relative path on this site: no scheme, no query, no fragment, no other host.
  assert.match(resource.href, /^\/resources\/[a-z0-9-]+\.xlsx$/);
});

test('public/resources/ holds that workbook and nothing else', () => {
  assert.deepEqual(readdirSync(new URL('public/resources/', root)), [resource.fileName]);
});

test('the workbook is the approved file: an Excel (zip) package of the approved size, SHA-256 and Git blob id', () => {
  assert.equal(file.subarray(0, 4).toString('hex'), '504b0304', 'a zip container, as an .xlsx is');
  assert.equal(file.length, 9294);
  assert.equal(createHash('sha256').update(file).digest('hex'), APPROVED_SHA256);
  const blob = createHash('sha1').update(Buffer.concat([Buffer.from(`blob ${file.length}\0`), file])).digest('hex');
  assert.equal(blob, '7f44b012d88923574ee63748ce06c3ec8885c80f');
  const { assets } = JSON.parse(readFileSync(new URL('scripts/approved-assets.json', root), 'utf8'));
  assert.equal(assets[PUBLIC_DOCUMENT], blob, 'the manifest approves exactly this content');
  assert.deepEqual(Object.keys(assets).filter(path => /\.xlsx?$/i.test(path)), [PUBLIC_DOCUMENT], 'no other workbook is approved');
});
