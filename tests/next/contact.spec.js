// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The Contact page on the Next.js build (/contact, /vi/contact), on desktop and on a phone: one form, one service per HMV
 * brand, the dialling codes, a real submission through the endpoint of each service (the API responses are mocked with
 * page.route; the endpoints themselves are covered by the unit tests), the corporate information, and the absence of any
 * sales mailbox or number. Runs in both projects.
 */
const LANGS = [
  { lang: 'en', path: '/contact', h1: 'Your next trade starts here.', submit: 'Send inquiry', retry: 'Try again', privacy: '/privacy',
    received: 'Your inquiry has been received.', failed: 'Your inquiry could not be sent. Your information has been retained. Please try again.',
    corporate: 'Corporate Information', management: 'Management Contact', desk: 'Open HMV Trade Desk', korea: 'south korea' },
  { lang: 'vi', path: '/vi/contact', h1: 'Cùng mở ra cơ hội thương mại.', submit: 'Gửi yêu cầu', retry: 'Thử lại', privacy: '/vi/privacy',
    received: 'HMV đã tiếp nhận yêu cầu của bạn.', failed: 'Chưa gửi được yêu cầu. Thông tin bạn nhập vẫn được giữ. Vui lòng thử lại.',
    corporate: 'Thông tin doanh nghiệp', management: 'Liên hệ ban lãnh đạo', desk: 'Mở HMV Trade Desk', korea: 'han quoc' },
];
const dataLayer = page => page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
const goto = (page, path) => page.goto(path, { waitUntil: 'networkidle' });
const form = page => page.locator('main form');
const field = (page, name) => form(page).locator(`[data-field="${name}"]`);
const brand = (page, name) => page.getByRole('radio', { name: new RegExp(`^${name}`) });
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
/** Fills the fields by their name in the request. */
const fill = async (page, answers) => {
  for (const [name, value] of Object.entries(answers)) await field(page, name).fill(value);
};
const CONTACT = { 'contact.company': 'Example Co', 'contact.email': 'ops@example.com' };
const SHIPMENT = { origin: 'Binh Duong, Vietnam', destination: 'Rotterdam, Netherlands', cargo: 'Cartons of machine parts', volume: '3 CBM' };
/** Answers the endpoint with `status()` and keeps what it was sent. */
const answerWith = async (page, url, status = () => 201) => {
  const posted = [];
  await page.route(`**${url}`, async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: status(), contentType: 'application/json', body: JSON.stringify(status() === 201 ? { reference: 'HMV-2026-7KQ4XM' } : { error: 'unavailable' }) });
  });
  return posted;
};

for (const c of LANGS) {
  test.describe(c.lang, () => {
    test('the heading, the four services, the corporate information; no horizontal scroll, no sales mailbox or number', async ({ page }) => {
      await goto(page, c.path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.h1);
      await expect(page.getByRole('radiogroup').first().locator('label')).toContainText(['HMV Global AgriTrade', 'HMV Global Logistics', 'HMV Global Sourcing', 'HMV Global Commerce Network']);
      await expect(brand(page, 'HMV Global AgriTrade')).toBeChecked();
      await expect(form(page).getByRole('link', { name: /Privacy|riêng tư/ })).toHaveAttribute('href', c.privacy);
      await expect(page.locator('main').getByRole('heading', { name: c.corporate })).toBeVisible();
      await expect(page.locator('main').getByRole('heading', { name: c.management })).toBeVisible();
      await expect(page.getByRole('button', { name: c.desk })).toBeVisible();
      // The management contact is the only mailto:/tel: on the page; no Call or WhatsApp button; no old hotline or mailbox.
      const links = await page.locator('main a[href^="mailto:"], main a[href^="tel:"], main a[href*="wa.me"], main a[href*="zalo"]').evaluateAll(a => a.map(e => e.getAttribute('href')));
      expect(links).toEqual(['mailto:minhho@hmv-global.com', 'tel:+84389335577']);
      await expect(page.locator('body')).not.toContainText(/909 123 456|support@|hmvglobal\.com|Hotline/);
      for (const name of ['HMV Global Logistics', 'HMV Global Sourcing', 'HMV Global Commerce Network']) {
        await brand(page, name).click();
        expect(await overflow(page), name).toBeLessThanOrEqual(0);
      }
    });

    test('the names of the channels stay inside their boxes on narrow phones', async ({ page }) => {
      await goto(page, c.path);
      for (const width of [320, 359, 360, 375, 390, 414, 430]) {
        await page.setViewportSize({ width, height: 800 });
        const cut = await form(page).getByRole('radio', { name: /^(WhatsApp|WeChat|Zalo|Telegram|LINE|KakaoTalk|Email)/ }).evaluateAll(radios => {
          if (radios.length !== 7) return ['channels: ' + radios.length];
          return radios.map(radio => /** @type {HTMLElement} */ (radio.closest('label'))).filter(row => row.scrollWidth > row.clientWidth).map(row => row.innerText);
        });
        expect(cut, `${width} px`).toEqual([]);
        expect(await overflow(page), `${width} px`).toBeLessThanOrEqual(0);
      }
    });

    test('keyboard: the services are a radio group, arrow keys switch them, and what was typed stays', async ({ page }) => {
      await goto(page, c.path);
      await field(page, 'destination').fill('Busan, South Korea');
      await brand(page, 'HMV Global AgriTrade').focus();
      // Held until it is selected: Radix selects on the focus that follows a key still down.
      await page.keyboard.down('ArrowRight');
      await expect(brand(page, 'HMV Global Logistics')).toBeChecked();
      await page.keyboard.up('ArrowRight');
      await expect(brand(page, 'HMV Global Logistics')).toBeFocused();
      await expect(field(page, 'destination')).toHaveValue('Busan, South Korea');
      await field(page, 'origin').fill('Hai Phong, Vietnam');
      await brand(page, 'HMV Global AgriTrade').click();
      await expect(field(page, 'origin')).toHaveCount(0);
      await brand(page, 'HMV Global Logistics').click();
      await expect(field(page, 'origin')).toHaveValue('Hai Phong, Vietnam');
      expect(await dataLayer(page)).toEqual([]);
    });

    test('logistics: checked first, its own endpoint and service, the reference, a lead counted once accepted', async ({ page }) => {
      const posted = await answerWith(page, '/api/logistics-inquiry');
      await goto(page, `${c.path}?service=logistics&utm_source=newsletter&utm_medium=email`);
      await expect(brand(page, 'HMV Global Logistics')).toBeChecked();
      await page.getByRole('button', { name: c.submit }).click();
      await expect(page.locator('p[id$="-error"]')).toHaveCount(7);
      await expect(field(page, 'need')).toBeFocused();
      expect(posted).toEqual([]);
      await field(page, 'need').selectOption('sea');
      await fill(page, { ...SHIPMENT, ...CONTACT });
      await field(page, 'consent.contact').check();
      await page.getByRole('button', { name: c.submit }).click();
      await expect(page.getByRole('heading', { name: c.received })).toBeFocused();
      await expect(page.getByText('HMV-2026-7KQ4XM')).toBeVisible();
      expect(posted).toHaveLength(1);
      expect(posted[0]).toMatchObject({ service: 'general-logistics-inquiry', source: 'contact_logistics', locale: c.lang, need: 'sea', ...SHIPMENT, contact: { company: 'Example Co', email: 'ops@example.com' }, consent: { contact: true } });
      expect(posted[0].context).toMatchObject({ utm: { source: 'newsletter', medium: 'email' } });
      const events = await dataLayer(page);
      expect(events).toEqual([{ event: 'generate_lead', product: 'general-logistics-inquiry', locale: c.lang, route: 'general_logistics_inquiry', source: 'contact_logistics' }]);
    });

    test('the phone number: the dialling codes to choose from, no third-party request; WhatsApp takes the number with its consent', async ({ page, baseURL }) => {
      const posted = await answerWith(page, '/api/inquiry');
      const flags = [];
      page.on('request', r => { if (/flag/i.test(r.url()) && !r.url().startsWith(String(baseURL))) flags.push(r.url()); });
      await goto(page, `${c.path}?product=dried-cassava-chips`);
      const country = page.locator('[data-slot="phone-country"]');
      await country.click();
      await page.locator('input[role="combobox"]').fill(c.korea);
      await expect(page.locator('[role="option"]')).toHaveCount(1);
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.keyboard.press('Enter');
      await expect(field(page, 'contact.phone')).toBeFocused();
      await expect(country).toContainText('+82');
      await expect(country.locator('svg').first()).toBeVisible();
      await field(page, 'contact.phone').pressSequentially('01012345678');
      await expect(field(page, 'contact.phone')).toHaveValue('010-1234-5678');
      await page.getByRole('radio', { name: /^WhatsApp/ }).click();
      await expect(field(page, 'contact.messaging')).toHaveValue('010-1234-5678');
      await fill(page, { destination: 'Busan', ...CONTACT });
      await field(page, 'consent.contact').check();
      await page.getByRole('button', { name: c.submit }).click();
      await expect(field(page, 'consent.messaging')).toBeFocused();
      expect(posted).toEqual([]);
      await field(page, 'consent.messaging').check();
      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await page.getByRole('button', { name: c.submit }).click();
      await expect(page.getByText(c.received)).toBeVisible();
      expect(posted[0]).toMatchObject({ product: 'dried-cassava-chips', contact: { preference: 'whatsapp', messaging: '+821012345678' }, consent: { contact: true, messaging: true } });
      expect(await dataLayer(page)).toEqual([{ event: 'generate_lead', product: 'dried-cassava-chips', locale: c.lang, route: 'rfq', source: 'contact_agriculture' }]);
      expect(flags).toEqual([]);
    });

    test('a failed send keeps the answers and shows the retry, never a success; the retry succeeds with the same key', async ({ page }) => {
      let status = 503;
      const posted = await answerWith(page, '/api/logistics-inquiry', () => status);
      await goto(page, `${c.path}?service=logistics`);
      await field(page, 'need').selectOption('sea');
      await fill(page, { ...SHIPMENT, ...CONTACT });
      await field(page, 'consent.contact').check();
      await page.getByRole('button', { name: c.submit }).click();
      await expect(form(page).getByRole('alert')).toHaveText(c.failed);
      await expect(field(page, 'destination')).toHaveValue(SHIPMENT.destination);
      expect(await dataLayer(page)).toEqual([]);
      status = 201;
      await page.getByRole('button', { name: c.retry }).click();
      await expect(page.getByText(c.received)).toBeVisible();
      expect(posted[1].idempotencyKey).toBe(posted[0].idempotencyKey);
    });
  });
}

test('a national number typed before its country is kept for the country chosen; the unit of an amount is never replaced', async ({ browser, baseURL }) => {
  // A computer whose clock names no single country: nothing is suggested.
  const context = await browser.newContext({ baseURL, timezoneId: 'UTC' });
  const page = await context.newPage();
  const posted = await answerWith(page, '/api/inquiry');
  await goto(page, '/contact?service=sourcing');
  await field(page, 'volume.amount').fill('50');
  await page.getByLabel('Unit').selectOption('kg');
  await brand(page, 'HMV Global AgriTrade').click();
  await expect(field(page, 'volume.amount')).toHaveValue('');
  await expect(form(page).getByRole('alert')).toContainText('You entered 50 kg');
  await field(page, 'product').selectOption('bananas');
  await field(page, 'destination').fill('Busan');
  await field(page, 'volume.amount').fill('2');
  await expect(form(page).getByRole('alert')).toHaveCount(0);
  await field(page, 'contact.email').fill('ops@example.com');
  await field(page, 'consent.contact').check();
  await field(page, 'contact.phone').pressSequentially('13800138000');
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(field(page, 'contact.phone')).toBeFocused();
  expect(posted).toEqual([]);
  await page.locator('[data-slot="phone-country"]').click();
  await page.locator('input[role="combobox"]').fill('china');
  await page.locator('[role="option"]').first().click();
  await expect(form(page)).toContainText('International number: +86 138 0013 8000');
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.getByText('Your inquiry has been received.')).toBeVisible();
  expect(posted[0]).toMatchObject({ product: 'bananas', volume: { amount: '2', unit: 'containers' }, contact: { phone: '+8613800138000' } });
  await context.close();
});

test('an inquiry not confirmed is retried with its own key after another service was sent', async ({ page }) => {
  const outcome = { status: 502, body: { error: 'unconfirmed' } };
  const posted = [];
  await page.route('**/api/inquiry', async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: outcome.status, contentType: 'application/json', body: JSON.stringify(outcome.body) });
  });
  const submit = page.locator('main form button[type="submit"]');
  await goto(page, '/contact?product=bananas');
  await fill(page, { destination: 'Busan', ...CONTACT });
  await field(page, 'consent.contact').check();
  await submit.click();
  await expect(form(page).getByRole('alert')).toContainText('could not confirm');
  await brand(page, 'HMV Global Sourcing').click();
  await field(page, 'sourcing.category').selectOption('packaging-materials');
  await fill(page, { 'sourcing.description': 'Kraft paper bags', destination: 'Tokyo' });
  await submit.click();
  await expect.poll(() => posted.length).toBe(2);
  await expect(submit).toBeEnabled();
  await brand(page, 'HMV Global AgriTrade').click();
  await expect(form(page).getByRole('alert')).toContainText('could not confirm');
  await submit.click();
  await expect.poll(() => posted.length).toBe(3);
  expect(posted[1].idempotencyKey).not.toBe(posted[0].idempotencyKey);
  expect(posted[2]).toEqual(posted[0]);
});

test('a gateway answers in the endpoint\'s place (empty, HTML, malformed): the inquiry may be stored, and only its exact retry is offered', async ({ page }) => {
  let reply = { status: 502, body: '' };
  const posted = [];
  await page.route('**/api/logistics-inquiry', route => {
    posted.push(route.request().postDataJSON());
    return route.fulfill(reply);
  });
  await goto(page, '/contact?service=logistics');
  await field(page, 'need').selectOption('sea');
      await fill(page, { ...SHIPMENT, ...CONTACT });
  await field(page, 'consent.contact').check();
  for (const status of [502, 503]) {
    for (const body of ['', '<html><body>Bad Gateway</body></html>', '{"error":"fail']) {
      reply = { status, body };
      // Another inquiry each time: once one may be stored, a later answer to the same one changes nothing.
      await field(page, 'destination').fill(`Port ${posted.length}`);
      for (const send of [1, 2]) {
        const sends = posted.length;
        await page.locator('main form button[type="submit"]').click();
        await expect.poll(() => posted.length, `${status} ${body}, send ${send}`).toBe(sends + 1);
        await expect(form(page).getByRole('alert')).toContainText('could not confirm');
        await expect(form(page).getByRole('alert').getByRole('button')).toHaveCount(0);
      }
      expect(posted.at(-1)).toEqual(posted.at(-2));
    }
  }
  expect(new Set(posted.map(p => p.idempotencyKey)).size).toBe(6);
});

test('a plain link to Contact opens the form on the subject of the page left; nothing about it is sent', async ({ page }) => {
  const contact = () => page.locator('footer a[href="/contact"]').first().click();
  await goto(page, '/products/dried-cassava-chips');
  await contact();
  await expect(field(page, 'product')).toHaveValue('dried-cassava-chips');
  await expect(form(page)).toContainText('from the page you viewed');
  await goto(page, '/ecosystem/commerce-network');
  await contact();
  await expect(brand(page, 'HMV Global Commerce Network')).toBeChecked();
  await expect(form(page).getByRole('heading', { level: 2 })).toHaveText('Partnership assessment');
  await goto(page, '/about');
  await contact();
  await expect(brand(page, 'HMV Global AgriTrade')).toBeChecked();
  await expect(field(page, 'product')).toHaveValue('');
});

test('nothing floats over the form: the Trade Desk\'s disc is not shown where it would cover it, and is where there is room', async ({ page }) => {
  await goto(page, '/contact');
  const disc = page.getByRole('button', { name: 'HMV Trade Desk', exact: true });
  for (const [width, height] of [[320, 640], [375, 667], [768, 1024], [1280, 800], [1340, 800]]) {
    await page.setViewportSize({ width, height });
    await expect(disc, `${width} px`).toBeHidden();
  }
  await page.setViewportSize({ width: 1341, height: 800 });
  await expect(disc).toBeVisible();
  const [box, card] = await Promise.all([disc.boundingBox(), form(page).boundingBox()]);
  expect(box?.x).toBeGreaterThanOrEqual((card?.x ?? 0) + (card?.width ?? 0));
});

test('the phone field\'s code cannot load: a plain telephone field, and the inquiry is still sent', async ({ page }) => {
  const posted = await answerWith(page, '/api/inquiry');
  // Its chunk is the one with the select's name.
  await page.route('**/_next/static/**/*.js', async route => {
    const answer = await route.fetch();
    await ((await answer.text()).includes('Country calling code') ? route.abort() : route.fulfill({ response: answer }));
  });
  await goto(page, '/contact?product=bananas');
  await expect(field(page, 'contact.phone')).toBeEnabled();
  await expect(page.locator('[data-slot="phone-country"]')).toHaveCount(0);
  await fill(page, { destination: 'Busan', ...CONTACT, 'contact.phone': '+84 912 345 678' });
  await field(page, 'consent.contact').check();
  await page.getByRole('button', { name: 'Send inquiry' }).click();
  await expect(page.getByText('Your inquiry has been received.')).toBeVisible();
  expect(posted[0].contact.phone).toBe('+84 912 345 678');
});

test('product links: a recognized English label or an id selects the product; anything else selects nothing', async ({ page }) => {
  for (const [query, id] of [['Cavendish%20bananas', 'bananas'], ['dried-cassava-chips', 'dried-cassava-chips'], ['Wind%20Energy', ''], ['%3Cimg%20src=x%3E', ''], ['constructor', '']]) {
    await goto(page, `/contact?product=${query}`);
    await expect(field(page, 'product')).toHaveValue(id);
    await expect(brand(page, 'HMV Global AgriTrade')).toBeChecked();
  }
});

test('the HMV Trade Desk opens from the Contact page', async ({ page }) => {
  await goto(page, '/contact');
  await page.getByRole('button', { name: 'Open HMV Trade Desk' }).click();
  await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible();
});

test('the footer states the corporate facts and maps the operating office; HMV Global Logistics offers no mailbox', async ({ page }) => {
  await goto(page, '/logistics');
  const footer = page.locator('footer');
  await expect(footer).toContainText('HMV GLOBAL CO., LTD');
  await expect(footer).toContainText('Tax ID: 0319744412');
  await expect(footer).toContainText('Operating Office: 5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street');
  await expect(footer).toContainText('Registered Address: 15A/17 Le Thanh Ton Street');
  expect(await footer.locator('iframe').getAttribute('src')).toContain(encodeURIComponent('240 Nguyen Dinh Chinh'));
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('main a[href="/contact?service=logistics&need=customs&from=logistics"]').first()).toBeVisible();
});

// The real endpoint validates before any delivery (a valid request: inquiry-endpoints.local-build.spec.js); it takes the
// logistics service only, never the consolidation's.
test('the footer map: Google is told the site only, never the page or its campaign tags; the visit keeps them', async ({ page, baseURL }) => {
  // The request the browser really makes, answered here.
  await page.route('https://www.google.com/maps**', route => route.fulfill({ contentType: 'text/html', body: '' }));
  const asked = page.waitForRequest(/^https:\/\/www\.google\.com\/maps/);
  await page.goto('/contact?utm_source=test-source&utm_campaign=test-campaign');
  await page.locator('footer iframe').scrollIntoViewIfNeeded();
  const request = await asked;
  expect((await request.allHeaders()).referer).toBe(`${new URL(baseURL).origin}/`);
  expect(request.url()).not.toMatch(/utm_|test-source|contact/);
  expect(await page.evaluate(() => sessionStorage.getItem('hmv_utm'))).toContain('test-source');
});

test('the real general logistics endpoint: 400 for an invalid or mismatched request', async ({ request }) => {
  const valid = {
    idempotencyKey: '3b1f6a9e-7c2d-4e85-9a40-1d2c3b4a5f60', locale: 'en', service: 'general-logistics-inquiry', source: 'contact_logistics',
    origin: 'Binh Duong, Vietnam', destination: 'Rotterdam, Netherlands', cargo: 'Cartons', volume: '3 CBM',
    contact: { company: 'Example Co', email: 'ops@example.com' }, consent: { contact: true },
  };
  const bad = await request.post('/api/logistics-inquiry', { data: { service: 'general-logistics-inquiry' } });
  expect(bad.status()).toBe(400);
  expect((await bad.json()).fields).toEqual(expect.arrayContaining(['origin', 'contact.email', 'consent.contact']));
  const unknown = await request.post('/api/logistics-inquiry', { data: { ...valid, need: 'teleport', market: 'us' } });
  expect([unknown.status(), (await unknown.json()).fields]).toEqual([400, ['need']]);
  const mismatched = await request.post('/api/logistics-inquiry', { data: { ...valid, service: 'vietnam-cambodia-consolidation' } });
  expect([mismatched.status(), (await mismatched.json()).fields]).toEqual([400, ['service']]);
});
