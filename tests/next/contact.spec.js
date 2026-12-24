// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The Contact page on the Next.js build (/contact, /vi/contact), on desktop and on a phone: one lane per business need, a
 * real submission through the endpoint of each lane that has a form here (the API responses are mocked with page.route; the
 * endpoints themselves are covered by the unit tests), the two lanes that lead to an intake of their own, the corporate
 * information, and the absence of any sales mailbox or number. Runs in both projects.
 */
const LANGS = [
  { lang: 'en', path: '/contact', h1: 'Your next trade starts here.', agriculture: 'Agricultural products', logistics: 'Shipments & customs', sourcing: 'A product to source', fulfillment: 'A fulfillment partnership', submit: 'Request Shipment Assessment',
    received: 'Your inquiry has been received.', failed: 'Your inquiry could not be sent. Your information has been retained. Please try again.',
    corporate: 'Corporate Information', management: 'Management Contact', desk: 'Open HMV Trade Desk' },
  { lang: 'vi', path: '/vi/contact', h1: 'Cùng mở ra cơ hội thương mại.', agriculture: 'Mua nông sản', logistics: 'Vận chuyển & hải quan', sourcing: 'Tìm nguồn hàng', fulfillment: 'Hợp tác fulfillment', submit: 'Gửi yêu cầu đánh giá vận chuyển',
    received: 'HMV đã tiếp nhận yêu cầu của bạn.', failed: 'Chưa gửi được yêu cầu. Thông tin bạn nhập vẫn được giữ. Vui lòng thử lại.',
    corporate: 'Thông tin doanh nghiệp', management: 'Liên hệ ban lãnh đạo', desk: 'Mở HMV Trade Desk' },
];
const dataLayer = page => page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
const goto = (page, path) => page.goto(path, { waitUntil: 'networkidle' });
const lane = (page, name) => page.locator(`section[aria-label="${name}"]`);
/** The inquiry type card: the radio itself is visually hidden, the buyer clicks its card. */
const choose = (page, name) => page.locator('label', { hasText: name }).click();

for (const c of LANGS) {
  test.describe(c.lang, () => {
    test('the heading, the inquiry types, the corporate information; no horizontal scroll, no sales mailbox or number', async ({ page }) => {
      await goto(page, c.path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.h1);
      const group = page.getByRole('radiogroup');
      await expect(group.getByRole('radio')).toHaveCount(4);
      await expect(page.getByRole('radio', { name: new RegExp(c.agriculture) })).toBeChecked();
      // Each need names the HMV brand that takes it.
      await expect(group.locator('label')).toContainText(['HMV AgriTrade', 'HMV Border Trade', 'HMV Sourcing', 'HMV Commerce Network']);
      await expect(page.locator('main').getByRole('heading', { name: c.corporate })).toBeVisible();
      await expect(page.locator('main').getByRole('heading', { name: c.management })).toBeVisible();
      await expect(page.getByRole('button', { name: c.desk })).toBeVisible();
      // The management contact is the only mailto:/tel: on the page; no Call or WhatsApp button; no old hotline or mailbox.
      const links = await page.locator('main a[href^="mailto:"], main a[href^="tel:"], main a[href*="wa.me"], main a[href*="zalo"]').evaluateAll(a => a.map(e => e.getAttribute('href')));
      expect(links).toEqual(['mailto:minhho@hmv-global.com', 'tel:+84389335577']);
      await expect(page.locator('body')).not.toContainText(/909 123 456|support@|hmvglobal\.com|Hotline/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('keyboard: the inquiry type is a radio group, arrow keys switch it with a visible focus, and what was typed stays', async ({ page }) => {
      const shipment = lane(page, c.logistics);
      await goto(page, c.path);
      const agriculture = page.getByRole('radio', { name: new RegExp(c.agriculture) });
      const logistics = page.getByRole('radio', { name: new RegExp(c.logistics) });
      const agricultureForm = page.locator('form.rfq-form');
      await agricultureForm.locator('input[id$="-destination"]').fill('Busan, South Korea');
      await agriculture.focus();
      // Held as long as a finger holds it: Radix selects on the focus that follows a key still down.
      await page.keyboard.press('ArrowRight', { delay: 60 });
      await expect(logistics).toBeChecked();
      await expect(logistics).toBeFocused();
      await expect(page.getByRole('button', { name: c.submit })).toBeVisible();
      await expect(agricultureForm).toBeHidden();
      await shipment.getByLabel(/^(Origin|Điểm xuất phát)/).fill('Hai Phong, Vietnam');
      await choose(page, c.agriculture);
      await expect(agricultureForm.locator('input[id$="-destination"]')).toHaveValue('Busan, South Korea');
      await choose(page, c.logistics);
      await expect(shipment.getByLabel(/^(Origin|Điểm xuất phát)/)).toHaveValue('Hai Phong, Vietnam');
      // Typing starts the Quick RFQ funnel; switching the type is no lead.
      expect((await dataLayer(page)).map(e => e.event)).not.toContain('generate_lead');
    });

    test('the other two needs lead to an intake of their own: the Trade Desk\'s sourcing request, the partnership assessment', async ({ page }) => {
      await goto(page, c.path);
      await choose(page, c.sourcing);
      await expect(page.locator('form:visible')).toHaveCount(0);
      await lane(page, c.sourcing).getByRole('button').click();
      const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
      await expect(desk).toBeVisible();
      await expect(desk.locator('textarea, input[type="text"]').first()).toBeVisible();
      expect(await dataLayer(page)).toEqual([{ event: 'trade_desk_open', source: 'contact_sourcing', locale: c.lang }]);
      await page.keyboard.press('Escape');
      await expect(desk).toBeHidden();
      await choose(page, c.fulfillment);
      await lane(page, c.fulfillment).getByRole('link').click();
      await expect(page).toHaveURL(new RegExp(`${c.lang === 'vi' ? '/vi' : ''}/ecosystem/commerce-network#request$`));
      await expect(page.locator('#request form')).toBeVisible();
    });

    test('general logistics: the validated form, its own endpoint and service, a non-Cambodia destination, the reference, a lead counted once accepted', async ({ page }) => {
      const shipment = lane(page, c.logistics);
      const posted = [];
      await page.route('**/api/logistics-inquiry', async route => {
        posted.push(route.request().postDataJSON());
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
      });
      await goto(page, `${c.path}?service=logistics&utm_source=newsletter&utm_medium=email`);
      await expect(page.getByRole('radio', { name: new RegExp(c.logistics) })).toBeChecked();
      await shipment.getByRole('button', { name: c.submit }).click();
      await expect(page.locator('p[id$="-error"]').first()).toBeVisible();
      expect(posted).toEqual([]);
      await shipment.getByLabel(/^(Origin|Điểm xuất phát)/).fill('Binh Duong, Vietnam');
      await shipment.getByLabel(/^(Destination|Điểm đến)/).fill('Rotterdam, Netherlands');
      await shipment.getByLabel(/^(Cargo description|Mô tả hàng hóa)/).fill('Cartons of machine parts');
      await shipment.getByLabel(/^(Estimated weight|Trọng lượng, thể tích)/).fill('3 CBM');
      await shipment.getByLabel(/^(Company|Công ty)/).fill('Example Co');
      await shipment.getByLabel(/^(Business email|Email doanh nghiệp)/).fill('ops@example.com');
      await shipment.getByRole('checkbox').check();
      await shipment.getByRole('button', { name: c.submit }).click();
      await expect(page.getByText(c.received)).toBeVisible();
      await expect(page.getByText('HMV-2026-7KQ4XM')).toBeVisible();
      expect(posted).toHaveLength(1);
      expect(posted[0]).toMatchObject({
        service: 'general-logistics-inquiry', source: 'contact_logistics', destination: 'Rotterdam, Netherlands', locale: c.lang,
        contact: { company: 'Example Co', email: 'ops@example.com' }, consent: { contact: true },
      });
      expect(posted[0].context).toMatchObject({ utm: { source: 'newsletter', medium: 'email' } });
      const events = await dataLayer(page);
      expect(events).toEqual([{ event: 'generate_lead', product: 'general-logistics-inquiry', locale: c.lang, route: 'general_logistics_inquiry', source: 'contact_logistics' }]);
      expect(JSON.stringify(events)).not.toMatch(/Example Co|ops@example|machine parts|Rotterdam/);
    });

    test('preferred channel: optional, by keyboard; an app asks its account and consent; email asks nothing more', async ({ page }) => {
      const shipment = lane(page, c.logistics);
      const posted = [];
      await page.route('**/api/logistics-inquiry', async route => {
        posted.push(route.request().postDataJSON());
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
      });
      await goto(page, `${c.path}?service=logistics`);
      for (const [label, value] of [[/^(Origin|Điểm xuất phát)/, 'Shenzhen'], [/^(Destination|Điểm đến)/, 'Phnom Penh'], [/^(Cargo description|Mô tả hàng hóa)/, 'Parts'],
        [/^(Estimated weight|Trọng lượng, thể tích)/, '3 CBM'], [/^(Company|Công ty)/, 'Example Co'], [/^(Business email|Email doanh nghiệp)/, 'ops@example.com']]) {
        await shipment.getByLabel(/** @type {RegExp} */ (label)).fill(String(value));
      }
      const channels = shipment.getByRole('radiogroup');
      await expect(channels.getByRole('radio')).toHaveCount(7);
      await expect(channels.getByRole('radio', { checked: true })).toHaveCount(0);
      await channels.getByRole('radio', { name: 'WhatsApp' }).focus();
      await page.keyboard.press('ArrowRight', { delay: 60 });
      await expect(channels.getByRole('radio', { name: 'WeChat' })).toBeChecked();
      await shipment.getByRole('checkbox').last().check();
      await shipment.getByRole('button', { name: c.submit }).click();
      const account = shipment.getByLabel(/WeChat.*(phone number|số điện thoại)/);
      await expect(account).toBeFocused();
      await expect(shipment.locator('p[id$="-error"]')).toHaveCount(2);
      await account.fill('li_ming-88');
      await shipment.getByRole('checkbox').first().check();
      await expect(shipment.locator('p[id$="-error"]')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      await shipment.getByRole('button', { name: c.submit }).click();
      await expect(page.getByText(c.received)).toBeVisible();
      expect(posted).toHaveLength(1);
      expect(posted[0]).toMatchObject({ contact: { email: 'ops@example.com', preference: 'wechat', messaging: 'li_ming-88' }, consent: { contact: true, messaging: true } });
      expect(JSON.stringify(await dataLayer(page))).not.toMatch(/li_ming|wechat/i);
    });

    test('a failed logistics send keeps the answers and shows the retry, never an email draft or a success; the retry succeeds with the same key', async ({ page }) => {
      const shipment = lane(page, c.logistics);
      const posted = [];
      let answer = 503;
      await page.route('**/api/logistics-inquiry', async route => {
        posted.push(route.request().postDataJSON());
        await route.fulfill(answer === 201
          ? { status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) }
          : { status: answer, contentType: 'application/json', body: JSON.stringify({ error: 'unavailable' }) });
      });
      const navigations = [];
      page.on('framenavigated', frame => navigations.push(frame.url()));
      await goto(page, `${c.path}?service=logistics`);
      await shipment.getByLabel(/^(Origin|Điểm xuất phát)/).fill('Binh Duong, Vietnam');
      await shipment.getByLabel(/^(Destination|Điểm đến)/).fill('Dubai, UAE');
      await shipment.getByLabel(/^(Cargo description|Mô tả hàng hóa)/).fill('Packaged goods');
      await shipment.getByLabel(/^(Estimated weight|Trọng lượng, thể tích)/).fill('1 pallet');
      await shipment.getByLabel(/^(Company|Công ty)/).fill('Example Co');
      await shipment.getByLabel(/^(Business email|Email doanh nghiệp)/).fill('ops@example.com');
      await shipment.getByRole('checkbox').check();
      await shipment.getByRole('button', { name: c.submit }).click();
      const alert = shipment.getByRole('alert');
      await expect(alert).toContainText(c.failed);
      await expect(alert.getByRole('button')).toHaveCount(1);
      await expect(shipment.getByLabel(/^(Destination|Điểm đến)/)).toHaveValue('Dubai, UAE');
      expect(await dataLayer(page)).toEqual([]);
      answer = 201;
      await alert.getByRole('button').click();
      await expect(page.getByText(c.received)).toBeVisible();
      expect(posted[1].idempotencyKey).toBe(posted[0].idempotencyKey);
      expect(navigations.filter(url => url.startsWith('mailto:'))).toEqual([]);
    });
  });
}

test('legacy product links: a recognized English label or an id selects the product; anything else selects nothing', async ({ page }) => {
  await goto(page, '/contact?product=Cavendish%20bananas');
  await expect(page.locator('form.rfq-form').getByLabel('Product', { exact: true })).toHaveValue('bananas');
  await goto(page, '/contact?product=dried-cassava-chips');
  await expect(page.locator('form.rfq-form').getByLabel('Product', { exact: true })).toHaveValue('dried-cassava-chips');
  for (const query of ['product=Wind%20Energy', 'product=%3Cimg%20src=x%3E', 'product=constructor']) {
    await goto(page, `/contact?${query}`);
    await expect(page.locator('form.rfq-form').getByLabel('Product', { exact: true })).toHaveValue('');
    await expect(page.getByRole('radio', { name: /Agricultural products/ })).toBeChecked();
  }
});

test('the agricultural lane is the Quick RFQ: its own call to action, posted to /api/inquiry, the lane as the analytics source', async ({ page }) => {
  const posted = [];
  await page.route('**/api/inquiry', async route => {
    posted.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
  });
  await goto(page, '/contact?product=dried-cassava-chips');
  const f = page.locator('form.rfq-form');
  await f.getByLabel('Destination', { exact: true }).fill('Busan, South Korea');
  await f.getByLabel('Estimated volume', { exact: true }).fill('500');
  await f.getByRole('button', { name: 'Continue' }).click();
  await f.getByLabel('Company', { exact: true }).fill('Example Foods B.V.');
  await f.getByLabel('Work email', { exact: true }).fill('buyer@example.com');
  await f.getByLabel('HMV may process this inquiry and reply to me.').check();
  await f.getByRole('button', { name: 'Submit Commercial Inquiry' }).click();
  await expect(page.getByText('Your inquiry has been received.')).toBeVisible();
  expect(posted).toHaveLength(1);
  expect(posted[0]).toMatchObject({ product: 'dried-cassava-chips', destination: 'Busan, South Korea', contact: { company: 'Example Foods B.V.' } });
  const events = await dataLayer(page);
  expect(events.at(-1)).toEqual({ event: 'generate_lead', product: 'dried-cassava-chips', locale: 'en', route: 'rfq', source: 'contact_agriculture' });
});

test('the HMV Trade Desk opens from the Contact page', async ({ page }) => {
  await goto(page, '/contact');
  await page.getByRole('button', { name: 'Open HMV Trade Desk' }).click();
  await expect(page.getByRole('dialog', { name: 'HMV Trade Desk' })).toBeVisible();
});

test('the footer states the corporate facts and maps the operating office; HMV Border Trade offers no mailbox', async ({ page }) => {
  await goto(page, '/logistics');
  const footer = page.locator('footer');
  await expect(footer).toContainText('HMV GLOBAL CO., LTD');
  await expect(footer).toContainText('Tax ID: 0319744412');
  await expect(footer).toContainText('Operating Office: 5th Floor, MDA Building, 240 Nguyen Dinh Chinh Street');
  await expect(footer).toContainText('Registered Address: 15A/17 Le Thanh Ton Street');
  expect(await footer.locator('iframe').getAttribute('src')).toContain(encodeURIComponent('240 Nguyen Dinh Chinh'));
  await expect(page.locator('main a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('main a[href="/contact?service=logistics"]').first()).toBeVisible();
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
  const mismatched = await request.post('/api/logistics-inquiry', { data: { ...valid, service: 'vietnam-cambodia-consolidation' } });
  expect([mismatched.status(), (await mismatched.json()).fields]).toEqual([400, ['service']]);
});
