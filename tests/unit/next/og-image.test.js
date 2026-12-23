import { test } from 'vitest';
import assert from 'node:assert/strict';
import { pageMetadata } from '@/next/seo.ts';
import { GET, dynamic } from '../../../app/og-image.png/route.tsx';

test('the share image: a PNG of the size the head tags announce, drawn at build time', async () => {
  const { openGraph, twitter } = pageMetadata({ lang: 'en', path: '/', title: 'T', description: 'D' });
  const [image] = openGraph.images;
  assert.deepEqual([image.url, twitter.images], ['/og-image.png', [image.url]]);
  assert.equal(dynamic, 'force-static');
  const response = await GET();
  assert.equal(response.headers.get('content-type'), 'image/png');
  const png = Buffer.from(await response.arrayBuffer());
  // The PNG signature, then the width and height of its header chunk.
  assert.equal(png.subarray(0, 8).toString('latin1'), '\x89PNG\r\n\x1a\n');
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [image.width, image.height]);
}, 20_000);
