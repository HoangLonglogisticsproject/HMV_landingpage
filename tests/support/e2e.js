import { test as base, expect } from '@playwright/test';

// The endpoints a page may ask without a double, because nothing comes of it: `GET /api/gift-lanes` takes nothing in and says what the gift
// lanes show anyway (the homepage in season, an open gift page); `POST /api/parcel-quote` works out what a parcel would cost, knows nobody
// and keeps nothing.
const ASKS = new Set(['/api/gift-lanes', '/api/parcel-quote']);

// `test` of every Playwright suite. A form is submitted against the test's own `page.route`, never against the server: a page's
// request to /api/ that the server has answered fails the test. A hosted preview may have a delivery configured, so there the
// request is stopped too; only there, because an interception also turns the browser's cache off. tests/README.md, "No test
// sends an inquiry".
const isApi = url => url.pathname.startsWith('/api/') && !ASKS.has(url.pathname);

export const test = base.extend({
  /** The endpoints whose records stay in the memory of this machine's server (next/parcels/store.js), for a *.local-build spec that says so. */
  simulated: [/** @type {string[]} */ ([]), { option: true }],
  context: async ({ context, simulated }, run) => {
    const answers = [];
    context.on('response', response => {
      const url = new URL(response.url());
      if (!isApi(url) || simulated.includes(url.pathname)) return;
      // An answer from `page.route` has no server address.
      answers.push(response.serverAddr().then(server => (server ? `${response.request().method()} ${response.url()}` : '')));
    });
    if (process.env.PLAYWRIGHT_BASE_URL) await context.route(isApi, route => route.abort());
    await run(context);
    expect((await Promise.all(answers)).filter(Boolean), 'answered by the server: intercept it with page.route').toEqual([]);
  },
});

export { expect };
