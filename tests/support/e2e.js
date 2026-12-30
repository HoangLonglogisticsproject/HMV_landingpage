import { test as base, expect } from '@playwright/test';

// `GET /api/gift-lanes` is the one endpoint a page may ask without a double: it takes nothing in and says what the gift lanes show anyway
// (the homepage in season, an open gift page).
const LANES = '/api/gift-lanes';

// `test` of every Playwright suite. A form is submitted against the test's own `page.route`, never against the server: a page's
// request to /api/ that the server has answered fails the test. A hosted preview may have a delivery configured, so there the
// request is stopped too; only there, because an interception also turns the browser's cache off. tests/README.md, "No test
// sends an inquiry".
const isApi = url => url.pathname.startsWith('/api/') && url.pathname !== LANES;

export const test = base.extend({
  context: async ({ context }, run) => {
    const answers = [];
    context.on('response', response => {
      if (!isApi(new URL(response.url()))) return;
      // An answer from `page.route` has no server address.
      answers.push(response.serverAddr().then(server => (server ? `${response.request().method()} ${response.url()}` : '')));
    });
    if (process.env.PLAYWRIGHT_BASE_URL) await context.route(isApi, route => route.abort());
    await run(context);
    expect((await Promise.all(answers)).filter(Boolean), 'answered by the server: intercept it with page.route').toEqual([]);
  },
});

export { expect };
