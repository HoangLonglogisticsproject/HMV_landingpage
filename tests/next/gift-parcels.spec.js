// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * The gift parcel page (/send-gifts-from-vietnam, /vi/gui-qua-tu-viet-nam). This build is a review copy (src/next/pageOpen.ts), so it is
 * noindex. The rules themselves are in the unit tests; here, what the visitor
 * meets, on desktop and on a phone. The intake is off and what a review copy shows in its place is simulated: no request may leave for an endpoint.
 * A test about the season opens the page on a day of its own (`?at=`, `IN_SEASON`), so it means the same on any day of the year.
 */
const IN_SEASON = 'at=2027-01-10T09:00';
const LANGS = [
  { lang: 'vi', notTaking: 'HMV chưa nhận kiện ở bước này.', after: /Tôi muốn đăng ký chờ chuyến sau Tết\./, ordinary: 'Tôi muốn gửi theo dịch vụ thường. Tôi hiểu quà có thể đến sau Tết.', full: 'Tuyến Mỹ đã hết tải trước Tết', missed: 'Ngày giao kiện bạn chọn đã quá hạn trước Tết', changeDay: 'Đổi ngày giao kiện', closed: 'gồm cả kiện bạn vừa nhập', instead: 'Lấy nội dung để sao chép', cutoff: /17:00 20 thg 1, 2027, giờ Việt Nam/, nextSend: 'gửi yêu cầu cho HMV', advice: 'Nhận tư vấn và báo giá', notBooked: 'Đây chưa phải là đặt chỗ.', path: '/vi/gui-qua-tu-viet-nam', other: '/send-gifts-from-vietnam', us: 'Mỹ', sender: 'Tôi gửi từ Việt Nam', check: 'Kiểm tra', separate: 'Tách món này ra', copy: 'Sao chép nội dung', copied: 'Đã sao chép. Yêu cầu chưa được gửi.', box: /PO Box/, add: 'Thêm món', tet: /Tết/, sample: 'Điền thông tin giả', send: 'Gửi thử (mô phỏng)', done: 'Đã mô phỏng. Chưa gửi tới HMV.' },
  { lang: 'en', notTaking: 'No parcel is taken yet.', after: /waiting list for a departure after Tết\./, ordinary: 'Send it with the ordinary service. I understand that it may arrive after Tết.', full: 'No room left to the United States before Tết', missed: 'The handover day you chose is too late for Tết', changeDay: 'Change the handover day', closed: 'yours included', instead: 'Get the text to copy instead', cutoff: /20 Jan 2027, 17:00, Vietnam time/, nextSend: 'send your request to HMV', advice: 'Taking questions and quotation requests', notBooked: 'Nothing is booked yet.', path: '/send-gifts-from-vietnam', other: '/vi/gui-qua-tu-viet-nam', us: 'United States', sender: 'I am sending from Vietnam', check: 'Check this shipment', separate: 'Take this item out', copy: 'Copy inquiry', copied: 'Copied. Not sent.', box: /PO boxes/, add: 'Add an item', tet: /Tết/, sample: 'Use made-up details', send: 'Simulate sending', done: 'Simulated. Not sent to HMV.' },
];
/** The check of each item, folded away under the short request: its address (#check) opens it. */
const box = page => page.locator('#check');
const id = (page, name) => page.locator(`#gift-${name}`);
const country = (page, value) => page.locator(`#gift-route-legend + [role=radiogroup] button[value="${value}"]`);
const role = (page, value) => page.locator(`#gift-role-legend + [role=radiogroup] button[value="${value}"]`);
const result = page => page.locator('[data-result]');
const inDays = n => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

async function fill(page, { route = 'US', zip = '02108', kind = 'clothes', address = 'street' } = {}) {
  await country(page, route).click();
  await role(page, 'sender').click();
  await id(page, 'zip').fill(zip);
  await id(page, 'address').selectOption(address);
  await id(page, 'p0-i0-kind').selectOption(kind);
  await id(page, 'p0-i0-name').fill('1 áo dài đỏ');
}

for (const c of LANGS) {
  test.describe(c.lang, () => {
    /** @type {string[]} */
    let sent;
    test.beforeEach(async ({ page }) => {
      sent = [];
      page.on('request', request => {
        const url = new URL(request.url());
        // The map of the footer talks to Google on every page.
        if (!url.hostname.endsWith('.google.com') && !url.hostname.endsWith('.googleapis.com') && (request.method() !== 'GET' || url.pathname.startsWith('/api/'))) sent.push(`${request.method()} ${request.url()}`);
      });
    });
    test.afterEach(() => expect(sent, 'nothing is sent from this page').toEqual([]));

    test('a review copy: open, never indexed, no B2B desk, the main navigation unchanged', async ({ page }) => {
      const response = await page.goto(c.path);
      expect(response?.status()).toBe(200);
      expect(response?.headers()['x-robots-tag']).toContain('noindex');
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', c.lang);
      await expect(page.getByRole('button', { name: /Trade Desk/ })).toHaveCount(0);
      await expect(page.locator('header nav a[href*="gui-qua"], header nav a[href*="send-gifts"]')).toHaveCount(0);
      for (const width of [320, 390, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}px`).toBe(0);
      }
    });

    test('from an empty form to a copied text, which says that it was not sent', async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.goto(`${c.path}#check`, { waitUntil: 'networkidle' });
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(id(page, 'route')).toBeFocused();
      await fill(page);
      await id(page, 'ready').fill(inDays(3));
      await id(page, 'need').fill(inDays(20));
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toHaveAttribute('data-result', 'REVIEW_REQUIRED');
      await expect(id(page, 'result')).toBeFocused();
      await box(page).getByRole('button', { name: c.instead }).click();
      await expect(id(page, 'origin')).toBeFocused();
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.instead }).click();
      await expect(id(page, 'draft')).toHaveValue(/02108[\s\S]*1 áo dài đỏ/);
      await box(page).getByRole('button', { name: c.copy }).click();
      await expect(page.getByText(c.copied)).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('02108');
      // Nothing typed is kept on the device or put in the address.
      expect(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }]))).not.toMatch(/02108|áo dài/);
      expect(page.url()).not.toMatch(/02108/);
    });

    test('an item outside the service is taken out, never renamed; the rest is checked again', async ({ page }) => {
      await page.goto(`${c.path}#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.add }).click();
      await id(page, 'p0-i1-kind').selectOption('animal');
      await id(page, 'p0-i1-name').fill('lạp xưởng');
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toHaveAttribute('data-result', 'OUT_OF_SCOPE');
      await expect(id(page, 'p0-i1-kind')).toBeDisabled();
      await box(page).getByRole('button', { name: c.separate }).click();
      await expect(id(page, 'p0-i1-kind')).toHaveCount(0);
      await expect(result(page)).toHaveCount(0);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toHaveAttribute('data-result', 'REVIEW_REQUIRED');
    });

    test('a PO box is refused for both countries; another country clears the postal code and the answer', async ({ page }) => {
      // Australia is not offered: a link that names it is answered by the short request.
      await page.goto(`${c.path}#check`, { waitUntil: 'networkidle' });
      await expect(country(page, 'AU')).toHaveCount(0);
      for (const [route, zip] of [['US', '92683'], ['CA', 'v6b1a1']]) {
        await fill(page, { route, zip, address: 'box' });
        await box(page).getByRole('button', { name: c.check, exact: true }).click();
        await expect(result(page)).toContainText(c.box);
      }
      await country(page, 'US').click();
      await expect(result(page)).toHaveCount(0);
      await expect(id(page, 'zip')).toHaveValue('');
    });

    test('the language menu keeps the form once; a reload does not', async ({ page }) => {
      await page.goto(`${c.path}?utm_source=facebook&utm_campaign=tet_2027_03_us#check`, { waitUntil: 'networkidle' });
      await fill(page);
      const menu = page.locator('button.hmv-lang-trigger:visible');
      if (!(await menu.count())) await page.locator('.site-nav .mobile-toggle').click();
      await menu.first().click();
      await page.getByRole('menuitem', { name: c.lang === 'vi' ? 'English' : 'Tiếng Việt' }).click();
      await page.waitForURL(url => url.pathname === c.other && url.search.includes('tet_2027_03_us'));
      await expect(id(page, 'zip')).toHaveValue('02108');
      await expect(id(page, 'p0-i0-name')).toHaveValue('1 áo dài đỏ');
      await page.reload({ waitUntil: 'networkidle' });
      await expect(id(page, 'zip')).toHaveValue('');
    });

    test('after Tết, or once it is too late to confirm a lane, the same page is the service of every day: words, picture, title and share picture', async ({ page }) => {
      const share = () => page.locator('meta[property="og:image"]').getAttribute('content');
      await page.goto(`${c.path}?${IN_SEASON}#check`);
      await expect(page.locator('h1')).toContainText(c.tet);
      await expect(page.locator('[data-season]')).toHaveAttribute('data-season', 'tet');
      const inSeason = await share();
      for (const at of ['2027-01-23T00:00', '2027-02-06T00:00']) {
        await page.goto(`${c.path}?at=${at}#check`);
        await expect(page.locator('[data-season]')).toHaveAttribute('data-season', 'regular');
        await expect(page).not.toHaveTitle(c.tet);
        await expect(page.locator('h1')).not.toContainText(c.tet);
        // A clean checkout has neither of the two pictures (public/media): then both are the site's own.
        if (/media\/gifts/.test(inSeason ?? '')) expect(await share()).not.toBe(inSeason);
      }
      expect(await page.content()).not.toMatch(c.tet);
    });

    test('the ordinary service, once confirmed, takes a parcel after the event; a lane closed in an emergency does not', async ({ page }) => {
      await page.goto(`${c.path}?at=2027-02-10T09:00&regular=US#check`, { waitUntil: 'networkidle' });
      expect(await page.locator('[data-lane]').evaluateAll(all => all.map(lane => /** @type {HTMLElement} */ (lane).dataset.state))).toEqual(['regular', 'pending']);
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      // What they came for: nothing to agree to.
      await expect(page.locator('[data-trial]')).toBeVisible();
      await expect(id(page, 'after')).toHaveCount(0);
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.sample }).click();
      await page.locator('#request-consent').click();
      await box(page).getByRole('button', { name: c.send }).click();
      await expect(page.locator('[data-trial] dl')).toContainText('International Gift Parcels · REGULAR');
      await expect(page.locator('main')).not.toContainText(c.tet);

      await page.goto(`${c.path}?at=2027-02-10T09:00&regular=US&closed=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toHaveAttribute('data-result', 'OUT_OF_SCOPE');
      await expect(result(page)).toContainText(c.closed);
      await expect(page.locator('[data-trial]')).toHaveCount(0);
    });

    test('each lane speaks for itself: to be confirmed, open, full, closed; a parcel is said to be taken only where one is, a question on any but a closed one', async ({ page }) => {
      const states = async query => {
        await page.goto(`${c.path}${query}#check`);
        return page.locator('[data-lane]').evaluateAll(all => all.map(lane => /** @type {HTMLElement} */ (lane).dataset.state));
      };
      expect(await states('')).toEqual(['pending', 'pending']);
      await expect(page.locator('main')).not.toContainText(c.notTaking);
      for (const lane of ['US', 'CA']) await expect(page.locator(`[data-lane=${lane}]`)).toContainText(c.advice);
      expect(await states('?closed=US')).toEqual(['closed', 'pending']);
      await expect(page.locator('[data-lane=US]')).not.toContainText(c.advice);
      expect(await states(`?${IN_SEASON}&open=US&full=CA`)).toEqual(['season', 'full']);
      await expect(page.locator('main')).not.toContainText(c.notTaking);
      expect(await states(`?${IN_SEASON}&late=US&closed=CA&to=au`)).toEqual(['late', 'closed']);
    });

    test('a full lane: a question, never a parcel; where HMV takes names for after Tết, only with the visitor’s own tick', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&full=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toContainText(c.full);
      await id(page, 'origin').fill('Đà Nẵng');
      await expect(result(page).locator('[data-option]')).toHaveAttribute('data-option', 'advice');
      await expect(id(page, 'after')).toHaveCount(0);
      await box(page).getByRole('button', { name: c.instead }).click();
      await expect(id(page, 'draft')).not.toHaveValue(c.after);

      await page.goto(`${c.path}?${IN_SEASON}&full=US&waitlist=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(page.locator('[data-trial]')).toBeVisible();
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.instead }).click();
      await expect(id(page, 'after')).toBeFocused();
      await expect(id(page, 'draft')).toHaveCount(0);
      await id(page, 'after').click();
      await box(page).getByRole('button', { name: c.instead }).click();
      await expect(id(page, 'draft')).toHaveValue(c.after);
    });

    test('a full lane whose ordinary service goes on: said about this parcel, sent only with the visitor’s own tick, and recorded as ordinary', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&full=US&regular=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page)).toContainText(c.full);
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.sample }).click();
      await page.locator('#request-consent').click();
      await box(page).getByRole('button', { name: c.send }).click();
      await expect(id(page, 'after')).toBeFocused();
      await page.getByText(c.ordinary).click();
      await box(page).getByRole('button', { name: c.send }).click();
      await expect(page.locator('[data-trial] dl')).toContainText('REGULAR · CONSULTATION · VN_SENDER · VN → US · REVIEW_REQUIRED');
    });

    test('without the code of the request form the page stays, says so, and loads again with what was chosen', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&open=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      // The connection dropped, or the site was updated since the page was opened.
      await page.route('**/_next/static/**', route => route.abort());
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      const told = result(page).getByRole('alert');
      await expect(told).toContainText(c.lang === 'vi' ? 'Chưa mở được biểu mẫu.' : 'The form could not be opened.');
      await page.unroute('**/_next/static/**');
      await Promise.all([page.waitForEvent('load'), told.getByRole('button').click()]);
      await expect(id(page, 'zip')).toHaveValue('02108');
      await expect(id(page, 'p0-i0-name')).toHaveValue('1 áo dài đỏ');
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(page.locator('[data-trial]')).toBeVisible();
    });

    test('a handover day after the cut-off is not a request for Tết; on the day itself the hour is shown', async ({ page }) => {
      await page.goto(`${c.path}?open=US&at=2027-01-15T09:00#check`, { waitUntil: 'networkidle' });
      await expect(page.locator('[data-lane=US]')).toContainText(c.cutoff);
      await fill(page);
      await id(page, 'ready').fill('2027-01-22');
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page).getByRole('heading', { name: c.missed })).toBeVisible();
      await expect(result(page)).toContainText(c.cutoff);
      expect(await result(page).locator('[data-option]').evaluateAll(all => all.map(li => /** @type {HTMLElement} */ (li).dataset.option))).toEqual(['earlier', 'advice']);
      await expect(result(page).getByRole('heading', { name: c.nextSend })).toBeVisible();
      await box(page).getByRole('button', { name: c.changeDay }).click();
      await expect(id(page, 'ready')).toBeFocused();
      await id(page, 'ready').fill('2027-01-20');
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await expect(result(page).locator('li').filter({ hasText: c.cutoff })).toHaveCount(1);
      await expect(result(page).getByRole('heading', { name: c.nextSend })).toBeVisible();
      await expect(page.locator('[data-trial]')).toHaveCount(1);
    });

    test('the campaign of the first page of the visit reaches the record, through a change of language and of choice', async ({ page }) => {
      const simulate = async () => {
        await fill(page, { route: 'CA', zip: 'V6B 1A1' });
        await country(page, 'US').click();
        await id(page, 'zip').fill('02108');
        await box(page).locator('form button[type=submit]').first().click();
        await id(page, 'origin').fill('Đà Nẵng');
        await box(page).getByRole('button', { name: /made-up details|thông tin giả/ }).click();
        await page.locator('#request-consent').click();
        await box(page).getByRole('button', { name: /Simulate sending|Gửi thử/ }).click();
        return page.locator('[data-trial] dl');
      };
      const tags = 'utm_source=zalo&utm_medium=social&utm_campaign=tet_2027_03_us';
      await page.goto(`${c.path}?to=us&${IN_SEASON}&open=US&${tags}#check`, { waitUntil: 'networkidle' });
      const menu = page.locator('button.hmv-lang-trigger:visible');
      if (!(await menu.count())) await page.locator('.site-nav .mobile-toggle').click();
      await menu.first().click();
      await page.getByRole('menuitem', { name: c.lang === 'vi' ? 'English' : 'Tiếng Việt' }).click();
      await page.waitForURL(url => url.pathname === c.other);
      await expect(await simulate()).toContainText(`Landing Page${c.path}UTMzalo / social / tet_2027_03_us`);
      // A visit that began elsewhere keeps its own campaign when another link of the season is opened.
      await page.evaluate(() => sessionStorage.clear());
      await page.goto('/about?utm_source=newsletter&utm_campaign=first', { waitUntil: 'networkidle' });
      await page.goto(`${c.path}?${IN_SEASON}&open=US&${tags}#check`, { waitUntil: 'networkidle' });
      await expect(await simulate()).toContainText('Landing Page/aboutUTMnewsletter / first');
    });

    test('a browser that blocks storage: the page works and the campaign is still known', async ({ page }) => {
      await page.addInitScript(() => Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));
      await page.goto(`${c.path}?${IN_SEASON}&open=US&utm_source=facebook&utm_medium=social&utm_campaign=tet_2027_01#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.sample }).click();
      await page.locator('#request-consent').click();
      await box(page).getByRole('button', { name: c.send }).click();
      await expect(page.locator('[data-trial] dl')).toContainText('facebook / social / tet_2027_01');
    });

    test('a link names the country and the role: chosen in the short request, where they are seen first; only marked in the check of each item', async ({ page }) => {
      await page.goto(`${c.path}?to=us&as=family#check`, { waitUntil: 'networkidle' });
      await expect(page.locator('#inquiry-to')).toHaveValue(c.us);
      await expect(page.locator('#request [role=radio][value=family]')).toHaveAttribute('aria-checked', 'true');
      await expect(box(page).locator('[role=radio][aria-checked=true]')).toHaveCount(0);
    });

    test('the simulated intake of a review copy shows the proposed classification and sends nothing', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&open=US#check`, { waitUntil: 'networkidle' });
      await fill(page);
      await box(page).getByRole('button', { name: c.check, exact: true }).click();
      await id(page, 'origin').fill('Đà Nẵng');
      await box(page).getByRole('button', { name: c.sample }).click();
      await box(page).getByRole('button', { name: c.send }).click();
      await expect(page.locator('#request-consent-error, [data-trial] [aria-invalid=true]').first()).toBeVisible();
      await page.locator('#request-consent').click();
      await box(page).getByRole('button', { name: c.send }).click();
      const trial = page.locator('[data-trial]');
      await expect(trial).toContainText(c.done);
      await expect(trial).toContainText('International Gift Parcels');
      await expect(trial).toContainText('TET_2027 · CONSULTATION · VN_SENDER · VN → US · REVIEW_REQUIRED');
      // Checked and simulated: counted in the page, and never as a lead.
      expect(await page.evaluate(() => /** @type {any} */ (window).dataLayer)).toEqual([
        { event: 'gift_check', destination: 'us', role: 'sender', outcome: 'review_required', locale: c.lang },
      ]);
    });

    test('a lane operations have not confirmed: advice or a quotation is asked for, said not to be a booking, and recorded as that', async ({ page }) => {
      for (const [at, season] of [[IN_SEASON, 'TET_2027'], ['at=2027-03-01T09:00', 'REGULAR']]) {
        await page.goto(`${c.path}?${at}#check`, { waitUntil: 'networkidle' });
        await fill(page);
        await box(page).getByRole('button', { name: c.check, exact: true }).click();
        await expect(result(page).locator('[data-option=advice]')).toContainText(c.notBooked);
        await id(page, 'origin').fill('Đà Nẵng');
        await box(page).getByRole('button', { name: c.sample }).click();
        await page.locator('#request-ask').selectOption('quote');
        await page.locator('#request-consent').click();
        await box(page).getByRole('button', { name: c.send }).click();
        await expect(page.locator('[data-trial] dl')).toContainText('Gift Parcel Quotation');
        await expect(page.locator('[data-trial] dl')).toContainText(`${season} · QUOTATION · SCHEDULE_NOT_CONFIRMED · VN_SENDER · VN → US · REVIEW_REQUIRED`);
      }
    });

    test('the short request: any country by typing, a phone keyboard or a mouse; simulated here as HMV would record it, nothing sent, no lead counted', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&from=home&utm_source=zalo&utm_medium=message&utm_campaign=tet_2027&utm_content=me_va_con#request`, { waitUntil: 'networkidle' });
      const form = page.locator('#request form');
      const to = page.locator('#inquiry-to');
      await form.locator('button[type=submit]').click();
      await expect(to).toBeFocused();
      await to.pressSequentially(c.lang === 'vi' ? 'ha lan' : 'netherl');
      await page.keyboard.press('Enter');
      await expect(to).toHaveValue(c.lang === 'vi' ? 'Hà Lan' : 'Netherlands');
      await expect(form.locator('[data-request]')).toHaveAttribute('data-request', 'check');
      await form.locator('[role=radio][value=sender]').click();
      await form.locator('#inquiry-kinds').click();
      await page.locator('#inquiry-name').fill('Nguyen Van Test');
      await form.locator('[role=radio][value=zalo]').click();
      await page.locator('#inquiry-reach').fill('+84912345678');
      await page.locator('#inquiry-consent').click();
      await page.locator('#inquiry-messaging').click();
      await form.locator('button[type=submit]').click();
      const record = form.locator('[data-simulated]');
      for (const said of ['Gift Parcel Route Inquiry', 'Netherlands (NL)', 'VN_SENDER', 'TET_2027', 'home_tet_event', 'zalo / message / tet_2027 / me_va_con', 'ROUTE_NOT_CONFIRMED']) await expect(record).toContainText(said);
      const heard = await page.evaluate(() => /** @type {any} */ (window).dataLayer);
      expect(heard.map(({ event }) => event)).toEqual(['form_start', 'destination_select']);
      expect(JSON.stringify(heard)).not.toMatch(/Nguyen|849/);
    });

    test('the nine featured destinations: a photograph each, one press fills the form, which takes advice or a quotation; at every width the page fits', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}`, { waitUntil: 'networkidle' });
      const cards = page.locator('#countries li a[href*="to="]');
      expect(await cards.evaluateAll(links => links.map(a => new URL(a.href).searchParams.get('to')))).toEqual(['us', 'gb', 'au', 'ca', 'kr', 'jp', 'sg', 'de', 'fr']);
      await page.locator('#inquiry-name').fill('Nguyen Van Test');
      for (const [i, name] of (c.lang === 'vi' ? ['Mỹ', 'Anh', 'Úc', 'Canada', 'Hàn Quốc', 'Nhật Bản', 'Singapore', 'Đức', 'Pháp'] : ['United States', 'United Kingdom', 'Australia', 'Canada', 'South Korea', 'Japan', 'Singapore', 'Germany', 'France']).entries()) {
        await cards.nth(i).click();
        await expect(page.locator('#inquiry-to')).toHaveValue(name);
        await expect(page.locator('#request [data-request]')).toHaveAttribute('data-request', 'lane');
      }
      // What was typed stays: the page was not loaded again.
      await expect(page.locator('#inquiry-name')).toHaveValue('Nguyen Van Test');
      for (const width of [320, 360, 390, 414, 768, 1024, 1366, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}`).toBe(0);
      }
    });

    test('a marketing link opens the form with its country, for each of the nine; a stopped one stays stopped', async ({ page }) => {
      for (const to of ['us', 'gb', 'au', 'ca', 'kr', 'jp', 'sg', 'de', 'fr']) {
        await page.goto(`${c.path}?${IN_SEASON}&to=${to}&as=family&utm_source=facebook&utm_medium=cpc&utm_campaign=tet_2027&utm_content=me_va_con#request`);
        await expect(page.locator('#request [data-request]'), to).toHaveAttribute('data-request', 'lane');
        await expect(page.locator('#inquiry-to'), to).not.toHaveValue('');
        await expect(page.locator('#request [role=radio][value=family]'), to).toHaveAttribute('aria-checked', 'true');
      }
      await page.goto(`${c.path}?${IN_SEASON}&closed=KR&to=kr#request`);
      await expect(page.locator('#request [data-request]')).toHaveAttribute('data-request', 'closed');
      await expect(page.locator('#countries li')).toHaveCount(9);
      await expect(page.locator('#countries a[href*="to=kr"]')).toHaveCount(0);
    });

    test('a country HMV stopped is not taken, by its name written under “somewhere else” either; the others go on', async ({ page }) => {
      await page.goto(`${c.path}?${IN_SEASON}&closed=US&to=us#request`, { waitUntil: 'networkidle' });
      await expect(page.locator('#request [data-request]')).toHaveAttribute('data-request', 'closed');
      await page.locator('#inquiry-to').fill(c.lang === 'vi' ? 'nơi khác' : 'somewhere');
      await page.keyboard.press('End');
      await page.locator('#request [role=option]').last().click();
      await page.locator('#inquiry-place').fill('California, USA');
      await page.locator('#request form button[type=submit]').click();
      await expect(page.locator('#inquiry-place-error')).toBeVisible();
    });
  });
}
