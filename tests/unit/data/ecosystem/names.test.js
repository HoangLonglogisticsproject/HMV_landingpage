import { test } from 'vitest';
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PARENT, architecture } from '@/data/ecosystem/architecture.js';
import { BRAND_LABELS } from '@/next/inquiry/classification.js';

// The four names the owner settled on 2026-12-31, and no other, in every file the site is made of: the pages, the notices, the share image,
// the metadata and public/llms.txt. One source has them (architecture.js); a sentence that writes one writes it whole.
const root = path.resolve(import.meta.dirname, '../../../..');
const NAMES = architecture('en').brands.map(brand => brand.name);
const files = globSync(['src/**/*.{js,jsx,ts,tsx}', 'app/**/*.{ts,tsx}', 'public/*.txt'], { cwd: root }).map(file => file.replaceAll('\\', '/'));
const read = file => readFileSync(path.join(root, file), 'utf8');

test('the four brands, spelled the same in both languages, each beginning with the parent', () => {
  assert.deepEqual(NAMES, ['HMV Global AgriTrade', 'HMV Global Logistics', 'HMV Global Sourcing', 'HMV Global Commerce Network']);
  assert.deepEqual(architecture('vi').brands.map(brand => brand.name), NAMES);
  assert.ok(NAMES.every(name => name.startsWith(`${PARENT} `)));
});

test('no file writes a former name, a fifth brand, a doubled prefix or a trademark sign', () => {
  assert.ok(files.length > 150);
  // "HMV Logistics Leads" is the name of a private Telegram channel, which stays.
  const others = /HMV (?:AgriTrade|Agri Trade|Border Trade|Sourcing|Commerce Network|Logistics(?! Leads)|Express|Global Express|Global Border Trade|Global HMV|Global Global)\b|(?:Global|AgriTrade|Logistics|Sourcing|Network) ?®/g;
  const found = files.flatMap(file => [...read(file).matchAll(others)].map(([text]) => `${file}: ${text}`));
  // The codes of the records written before (classification.js), which its table turns into the names.
  assert.deepEqual(found.filter(line => !line.startsWith('src/next/inquiry/classification.js: ')), []);
});

test('a record’s brand is shown by the site’s name; its former name is the code a report joins on', () => {
  assert.deepEqual(BRAND_LABELS, { 'HMV AgriTrade': NAMES[0], 'HMV Border Trade': NAMES[1], 'HMV Sourcing': NAMES[2], 'HMV Commerce Network': NAMES[3] });
  // A rule written with a code the table does not have would show the code itself.
  const codes = read('src/next/inquiry/classification.js').match(/'HMV (?!Global )[^']+'/g).map(code => code.slice(1, -1));
  assert.deepEqual(codes.filter(code => !Object.hasOwn(BRAND_LABELS, code)), []);
});
