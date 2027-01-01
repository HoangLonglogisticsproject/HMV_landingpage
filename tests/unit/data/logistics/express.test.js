import { test } from 'vitest';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FEATURED } from '@/data/logistics/destinations';
import { expressDestinations } from '@/data/logistics/expressDestinations';
import { FREIGHT_MARKETS, MARKETS } from '@/data/logistics/freight';
import { LANES } from '@/data/logistics/giftSeason';
import { logisticsServices } from '@/data/logistics/services';
import { LaneFlag } from '@/features/gift-parcels/LaneFlag';

test('the nine destinations for parcels: a lane, a flag, a photograph and an official page each', () => {
  assert.deepEqual(Object.keys(LANES), FEATURED);
  for (const lang of ['en', 'vi']) {
    assert.deepEqual(expressDestinations(lang).map(({ id }) => id), FEATURED);
    for (const { id, name, place, photo, rules } of expressDestinations(lang)) {
      assert.ok(name && place, id);
      assert.ok(existsSync(`public/media/${photo.file}`), photo.file);
      assert.match(rules.url, /^https:\/\/www\./, id);
      assert.match(renderToStaticMarkup(h(LaneFlag, { id })), /<img/, id);
    }
  }
});

test('commercial freight has markets of its own: a parcel destination is not one because of that, and no service names a country for the other', () => {
  assert.deepEqual(FREIGHT_MARKETS, ['us', 'indonesia', 'singapore', 'malaysia', 'taiwan', 'korea', 'canada']);
  const freight = FREIGHT_MARKETS.map(id => MARKETS[id].en);
  for (const name of ['United Kingdom', 'Australia', 'Japan', 'Germany', 'France']) {
    assert.ok(expressDestinations('en').some(d => d.name === name), name);
    assert.ok(!freight.includes(name), name);
  }
  for (const lang of ['en', 'vi']) {
    const { items } = logisticsServices(lang);
    assert.deepEqual(items.map(({ id }) => id), ['freight', 'customs', 'cross-border', 'express']);
    // Long Thanh is a plan; no parcel text speaks of cargo, no freight text of gifts.
    assert.doesNotMatch(JSON.stringify(items), /Long Th[aà]nh/);
    assert.doesNotMatch(items[3].text, /cargo|freight|hàng hóa|container/i);
  }
});
