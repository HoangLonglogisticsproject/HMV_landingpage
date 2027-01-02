// @ts-check
import { test, expect } from '../support/e2e.js';

/**
 * Parcels of individuals, from Vietnam and to it (/international-parcels, /vi/gui-hang-quoc-te), walked from the first question to the
 * registration code, on desktop and on a phone. This build is a review copy: its prices are the repository's example and its registrations stay in
 * the memory of this machine's server, so the whole way is real but the last mile. What the server refuses, and why, is in
 * tests/unit/next/parcels/. Each test is on a day of its own (`?at=`), so that it means the same on any day of the year.
 */
const REGISTER = '/api/parcel-registration';
test.use({ simulated: [REGISTER], reducedMotion: 'reduce' });

const SEASON = 'at=2027-01-10T09:00';
const VI = '/vi/gui-hang-quoc-te';
const CODE = /^HMV-P-\d{4}-[A-Z0-9]{6}$/;
/** What must be in no address, no page a link opens, no answer of the server. */
const PRIVATE = ['Nguoi Thu Mot', 'Nguoi Thu Hai', '900000001', '5550100001', 'Duong Thu', 'Example St'];
const NINE = [['US', 'Mỹ'], ['GB', 'Anh'], ['AU', 'Úc'], ['CA', 'Canada'], ['KR', 'Hàn Quốc'], ['JP', 'Nhật Bản'], ['SG', 'Singapore'], ['DE', 'Đức'], ['FR', 'Pháp']];

const isPhone = page => page.viewportSize().width < 1024;
const open = (page, query = '') => page.goto(`${VI}?${SEASON}${query && '&'}${query}`, { waitUntil: 'networkidle' });
const field = (page, name) => page.locator(`#parcel-${name}`);
const order = (page, name) => page.locator(`#order-${name}`);
const country = (page, name) => page.getByRole('radio', { name, exact: true });
/** A country or a direction, pressed where a visitor presses it: on its name. */
const choose = (page, name) => page.locator('label').filter({ has: page.getByRole('radio', { name, exact: true }) }).click();
const button = (page, name) => page.getByRole('button', { name, exact: true });
const step = page => page.locator('#step-title');
/** Where the running total is: in a bar that stays in sight on a phone, in the summary beside the services on a wide screen. */
const total = page => (isPhone(page) ? page.locator('[data-bar] output') : page.locator('section[aria-labelledby=summary-title] output'));
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

/** A place, as it is searched for: where several answer to a name, none is taken until it has been moved to. */
const pick = async (page, name, query) => {
  await field(page, name).fill(query);
  if (!await field(page, name).getAttribute('aria-activedescendant')) await field(page, name).press('ArrowDown');
  await field(page, name).press('Enter');
};
const GIFT = 'Quà tặng, không ai trả tiền món hàng';
const SALE = 'Hàng để bán, hàng mẫu, hàng công ty';
/** Áo dài as a gift, 2 kg in a box of 30 × 20 × 20 cm, from Ho Chi Minh City to California: the sample of the brief. */
async function describeParcel(page, { vn = 'ho chi minh', zip = '92683', kind = 'clothes', name = 'Áo dài lụa', purpose = GIFT, kg = '2', size = ['30', '20', '20'] } = {}) {
  await pick(page, 'vn', vn);
  if (zip) await field(page, 'zip').fill(zip);
  await field(page, 'i0-kind').selectOption(kind);
  await field(page, 'i0-name').fill(name);
  await page.getByRole('radio', { name: purpose }).click();
  for (const [id, value] of [['kg', kg], ['l', size[0]], ['w', size[1]], ['h', size[2]]]) await field(page, id).fill(value);
}
const seePackages = async page => {
  await button(page, 'Xem gói vận chuyển').click();
  await expect(step(page)).toHaveText('Chọn gói vận chuyển');
};
/** To the order of the sample: Priority, pickup, the wrapping for Tết. */
async function toOrder(page) {
  await choose(page, 'Mỹ');
  await describeParcel(page);
  await seePackages(page);
  await page.locator('[data-package=priority]').click();
  await page.locator('[data-addon=pickup]').click();
  await page.locator('[data-addon=giftWrap]').click();
  await expect(total(page)).toContainText('1.750.000');
  await button(page, 'Tiếp tục').click();
  await expect(step(page)).toHaveText('Xác nhận đơn gửi');
}
/** `ticks`: `origin` is the first answer of its question, that everything was made where the parcel leaves from. */
async function fillOrder(page, values, ticks = ['origin', 'agree', 'people', 'goods']) {
  for (const [name, value] of Object.entries(values)) await order(page, name).fill(value);
  for (const name of ticks) await order(page, name).click();
}
const SENDER = { name: 'Nguoi Thu Mot', phone: '+84 900000001', pickupStreet: '12 Duong Thu', pickupWard: 'Phuong Thu', recipientName: 'Nguoi Thu Hai', recipientPhone: '+1 5550100001', street: '1 Example St', town: 'Westminster', amount0: '1.500.000' };
/** The same, brought to HMV: nobody collects it. */
const BROUGHT = Object.fromEntries(Object.entries(SENDER).filter(([name]) => !name.startsWith('pickup')));
const registration = page => page.locator('[data-registration]');
/** HMV's scale, played on a review copy: the same box, another weight, and a fee that came up. */
async function weigh(page, kg, fee = '', name = 'Cân thử') {
  for (const [side, value] of [['kg', kg], ['l', '30'], ['w', '20'], ['h', '20']]) await page.locator(`#try-${side}`).fill(value);
  await page.locator('#try-fee').selectOption(fee);
  await button(page, name).click();
  await expect(page.locator('[data-weighed]')).toBeVisible();
}

test.describe('three journeys, to the end', () => {
  test('an ordinary parcel to the U.S., with what the customer added: registered without anybody at HMV, and seen again from its link', async ({ page, context }) => {
    await open(page, 'from=home_destination&utm_source=zalo');
    await toOrder(page);
    await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
    // Said where the value is written, before the recipient is surprised by it; and nowhere that a parcel is free of duty.
    await expect(page.locator('[data-duty=gift]')).toContainText('tới 100 USD mỗi người nhận mỗi ngày. Hải quan quyết định');
    await fillOrder(page, SENDER);
    await button(page, 'Đăng ký gửi kiện').click();
    await expect(registration(page)).toHaveAttribute('data-registration', 'REGISTERED_AWAITING_HANDOVER');
    const code = await page.locator('[data-code]').innerText();
    expect(code).toMatch(CODE);
    await expect(registration(page)).toContainText('1.750.000');
    await expect(registration(page)).toContainText('Đây chưa phải mã vận đơn');
    // Nothing that has not happened: not booked, not paid, not received.
    await expect(registration(page)).not.toContainText(/đã đặt chỗ|đã thanh toán|đã nhận kiện|đang vận chuyển/i);
    expect(await page.evaluate(() => /** @type {any} */ (window).dataLayer.map(({ event }) => event))).not.toContain('parcel_registration');

    // The address has the way, the source and the campaign, and no word of this registration: whoever measures visits reads addresses.
    const own = new URL(page.url());
    expect([own.hash, ...['way', 'to', 'as', 'from', 'utm_source'].map(name => own.searchParams.get(name))]).toEqual(['#done-1', 'out', 'us', 'sender', 'home_destination', 'zalo']);
    await page.reload({ waitUntil: 'networkidle' });
    await expect(page.locator('[data-code]')).toHaveText(code);

    // Somebody the link was sent to: another tab, which knows nothing of this one. It says the way, not the campaign that brought the customer here.
    const link = await page.getByRole('textbox', { name: 'Liên kết xem lại đơn' }).inputValue();
    expect(new URL(link).search).toBe('?way=out&to=us');
    expect(new URL(link).hash.startsWith(`#${code}.`)).toBe(true);
    const guest = await context.newPage();
    const answer = guest.waitForResponse(response => response.url().includes(REGISTER));
    await guest.goto(link, { waitUntil: 'networkidle' });
    await expect(guest.locator('[data-code]')).toHaveText(code);
    expect(new URL(guest.url()).hash).toBe('#done-1');
    const seen = [link, await guest.locator('main').innerText(), await (await answer).text(), (await answer).url()];
    for (const secret of PRIVATE) for (const text of seen) expect(text.replaceAll(/[\s-]/g, '')).not.toContain(secret.replaceAll(' ', ''));
    // The key is the link's: the code alone opens nothing, and the key never reaches a server's log.
    expect(new URL((await answer).url()).search).toBe('');
    await guest.goto(link.replace(/\.[\w-]+$/, '.00000000-0000-4000-8000-000000000000'), { waitUntil: 'networkidle' });
    // Put into the page that is open, and then loaded again: a reload in the same few milliseconds, as nobody can press, finds the address half changed.
    await expect(registration(guest)).toHaveAttribute('data-registration', 'missing');
    await guest.reload();
    await expect(registration(guest)).toHaveAttribute('data-registration', 'missing');
  });

  test('somebody in the U.S. books for the family who sends from Vietnam: they are the recipient, the family is who HMV collects from', async ({ page }) => {
    await page.goto('/vi', { waitUntil: 'domcontentloaded' });
    await open(page, 'from=home_family&as=family&to=us');
    await describeParcel(page);
    await seePackages(page);
    await page.locator('[data-package=economy]').click();
    await page.locator('[data-addon=pickup]').click();
    await button(page, 'Tiếp tục').click();
    // The way of the parcel is from Vietnam, whoever registers it from wherever.
    await expect(page.getByRole('radio', { name: 'Tôi nhận, đang ở Mỹ' })).toBeChecked();
    await expect(order(page, 'senderName')).toBeVisible();
    await expect(order(page, 'recipientName')).toHaveCount(0);
    await expect(page.getByText('Địa chỉ lấy hàng tại TP. Hồ Chí Minh')).toBeVisible();
    await fillOrder(page, { name: 'Nguoi Thu Mot', phone: '+1 5550100001', senderName: 'Nguoi Thu Hai', senderPhone: '+84 900000001', pickupStreet: '12 Duong Thu', pickupWard: 'Phuong Thu', street: '1 Example St', town: 'Westminster', amount0: '60' });
    // Sixty, with the currency still at đồng, is no value to declare.
    await button(page, 'Đăng ký gửi kiện').click();
    await expect(order(page, 'amount0')).toBeFocused();
    await order(page, 'currency').selectOption('USD');
    await button(page, 'Đăng ký gửi kiện').click();
    await expect(page.locator('[data-code]')).toHaveText(CODE);
    await expect(registration(page)).toContainText('1.050.000');
  });

  test('from the U.S. to Vietnam: HMV has not confirmed the route, and every step says so; a question HMV answers, and never 0 đồng', async ({ page }) => {
    await open(page, 'way=in&to=us');
    await field(page, 'zip').fill('77036');
    await expect(field(page, 'region')).toHaveValue('Texas');
    await describeParcel(page, { vn: 'can tho', zip: '', kg: '5', size: ['40', '30', '25'] });
    await button(page, 'Kiểm tra điều kiện').click();
    await expect(step(page)).toHaveText('HMV kiểm tra tuyến này trước');
    await expect(page.locator('[data-package]')).toHaveCount(0);
    await expect(total(page)).toHaveText('Chờ HMV kiểm tra tuyến');
    await page.getByRole('radio', { name: 'Nhận hàng nhanh' }).click();
    await button(page, 'Nhờ HMV kiểm tra tuyến').click();
    await page.getByRole('radio', { name: 'Tôi gửi, đang ở Mỹ' }).click();
    // No street, no value and no other person for a route that may never be served.
    for (const name of ['street', 'amount0', 'recipientName']) await expect(order(page, name)).toHaveCount(0);
    await fillOrder(page, { name: 'Nguoi Thu Mot', phone: '+1 5550100001', note: 'Goi sau 18 gio' }, ['agree']);
    await button(page, 'Gửi yêu cầu kiểm tra tuyến').click();
    await expect(registration(page)).toHaveAttribute('data-registration', 'AWAITING_ROUTE_CHECK');
    await expect(page.locator('[data-code]')).toHaveText(CODE);
    await expect(registration(page)).toContainText('Chưa có gì được đặt chỗ');
    await expect(registration(page)).toContainText('Nhận hàng nhanh');
    await expect(registration(page)).not.toContainText(/đã xác nhận|sẽ nhận kiện|Chờ HMV báo giá/);
    expect(await page.locator('main').innerText()).not.toMatch(/(^|[^\d.])0\s?(₫|đồng|VND)/);
  });
});

test('nine countries and any other, both ways: each asks for its own places, and the page says what HMV can do on each: a price, a quotation, or only a look into the route', async ({ page }) => {
  await open(page);
  const note = page.locator('[data-lane]');
  for (const [way, answer] of [['Gửi từ Việt Nam', 'quoted'], ['Gửi về Việt Nam', 'check']]) {
    await choose(page, way);
    for (const [id, name] of NINE) {
      await choose(page, name);
      const isPriced = id === 'US' && way === 'Gửi từ Việt Nam';
      await expect(note).toHaveAttribute('data-lane', isPriced ? 'priced' : answer);
      await expect(button(page, isPriced ? 'Xem gói vận chuyển' : 'Kiểm tra điều kiện')).toBeVisible();
      // Many places in each country, as in Vietnam; a city-state is one.
      await expect(field(page, 'region')).toHaveCount(id === 'SG' ? 0 : 1);
      await expect(field(page, 'vn')).toBeVisible();
    }
    // Any other country, by its name; one the list does not know is written.
    await choose(page, 'Nước khác');
    await pick(page, 'other', 'new zealand');
    await expect(note).toHaveAttribute('data-lane', 'check');
    await expect(field(page, 'city')).toBeVisible();
    expect(new URL(page.url()).searchParams.get('to')).toBe('nz');
  }
});

test('every page that leads here leads to the same way: the direction and the country the visitor said stand, and a link that says its own goes before them', async ({ page }) => {
  // Somebody in Vietnam waits for a parcel from Japan, and looks around the site before they describe it.
  await open(page, 'way=in&to=jp');
  const isOn = async (way, name, search) => {
    await expect.poll(() => new URL(page.url()).search).toBe(search);
    await expect(page.getByRole('radio', { name: way, exact: true })).toBeChecked();
    await expect(country(page, name)).toBeChecked();
  };
  for (const [path, from] of [['/vi/logistics', 'logistics'], ['/vi/contact', 'contact'], ['/vi/tinh-trang-kien-hang', 'status']]) {
    await page.goto(path, { waitUntil: 'networkidle' });
    await page.locator(`main a[href="${VI}?from=${from}"]`).first().click();
    await isOn('Gửi về Việt Nam', 'Nhật Bản', `?from=${from}&way=in&to=jp`);
  }
  // A gift leaves from Vietnam, whatever was said before: its page says so in its link.
  await page.goto(`/vi/gui-qua-tu-viet-nam?${SEASON}&to=kr`, { waitUntil: 'networkidle' });
  await page.locator(`main a[href^="${VI}?from=gifts"]`).first().click();
  await isOn('Gửi từ Việt Nam', 'Hàn Quốc', '?from=gifts&way=out&to=kr');
  // A post's link in the same tab, then again in a tab whose storage is gone: the address alone is enough.
  const post = `way=in&to=us&as=family&utm_source=facebook&utm_campaign=tet_2027`;
  for (const prepare of [() => {}, () => page.evaluate(() => sessionStorage.clear())]) {
    await prepare();
    await page.goto(`${VI}?${post}`, { waitUntil: 'networkidle' });
    await isOn('Gửi về Việt Nam', 'Mỹ', `?${post}`);
    await page.reload({ waitUntil: 'networkidle' });
    await isOn('Gửi về Việt Nam', 'Mỹ', `?${post}`);
  }
});

test('a lane HMV has stopped one way is stopped that way alone, on the page and for the server', async ({ page }) => {
  await open(page, 'closed=KR&closedIn=JP');
  const note = page.locator('[data-lane]');
  for (const [way, closed, taken, answer] of [['Gửi từ Việt Nam', 'Hàn Quốc', 'Nhật Bản', 'quoted'], ['Gửi về Việt Nam', 'Nhật Bản', 'Hàn Quốc', 'check']]) {
    await choose(page, way);
    await choose(page, taken);
    await expect(note).toHaveAttribute('data-lane', answer);
    // Said on the choice itself, before it is made.
    await choose(page, `${closed} tạm ngưng`);
    await expect(note).toHaveAttribute('data-lane', 'closed');
  }
  await pick(page, 'vn', 'da nang');
  await pick(page, 'region', 'osaka');
  await field(page, 'i0-kind').selectOption('clothes');
  await field(page, 'i0-name').fill('Áo khoác');
  await page.getByRole('radio', { name: GIFT }).click();
  for (const [id, value] of [['kg', '3'], ['l', '30'], ['w', '30'], ['h', '20']]) await field(page, id).fill(value);
  await button(page, 'Kiểm tra điều kiện').click();
  await expect(step(page)).toHaveText('Thông tin kiện hàng');
  await expect(page.locator('#parcel-country-error')).toContainText('tạm ngưng');
  // Past the page's own check, the server says the same, and nothing can be registered.
  await page.evaluate(() => { location.hash = 'service'; });
  await expect(page.locator('[data-stopped]')).toBeVisible();
  for (const name of ['Yêu cầu báo giá', 'Nhờ HMV kiểm tra tuyến']) await expect(button(page, name)).toHaveCount(0);
});

test('goods for sale are cargo: said at the question, and the parcel goes no further than the way to the freight desk', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page, { purpose: SALE });
  await expect(page.locator('main form')).toContainText('Hàng để bán đi theo hàng thương mại');
  await button(page, 'Xem gói vận chuyển').click();
  await expect(page.locator('[data-stopped]')).toBeVisible();
  await expect(page.locator('[data-stopped]').getByRole('link', { name: 'Yêu cầu báo giá hàng thương mại' })).toHaveAttribute('href', /^\/vi\/contact\?/);
  await expect(page.locator('[data-package]')).toHaveCount(0);
});

test('a package without a price of its own is asked for, and the others are still there to register now', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page);
  await seePackages(page);
  await page.locator('[data-package=premium]').click();
  await expect(page.locator('[data-asks]')).toContainText('Muốn đăng ký ngay, bạn chọn gói đã có giá');
  await expect(total(page)).toHaveText('Chờ HMV báo giá');
  await button(page, 'Yêu cầu báo giá').click();
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, { name: 'Nguoi Thu Mot', phone: '+84 900000001' }, ['agree']);
  await button(page, 'Gửi yêu cầu báo giá').click();
  await expect(registration(page)).toHaveAttribute('data-registration', 'AWAITING_HMV_PRICE');
  await expect(registration(page)).toContainText('Gói Premium');
});

test('brought to HMV: the nearest point, its hours and its holidays are on the page, so that nobody has to call', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page, { vn: 'hai phong' });
  await seePackages(page);
  await page.locator('[data-package=priority]').click();
  await button(page, 'Tiếp tục').click();
  await expect(page.locator('[data-point]')).toHaveCount(2);
  // 10 January 2027 is a Sunday: the next opening, not a promise that somebody is there.
  await expect(page.locator('[data-point=north]')).toContainText('Mở cửa lúc 08:30');
  await expect(page.locator('[data-handover]')).toContainText('Nghỉ từ 4/2/2027 đến 10/2/2027');
  await expect(page.locator('[data-handover]')).toContainText('Địa chỉ ví dụ, không phải của HMV');
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, BROUGHT);
  await button(page, 'Đăng ký gửi kiện').click();
  await expect(registration(page)).toContainText('Mang kiện tới một trong các điểm dưới đây');
  await expect(page.locator('[data-point]')).toHaveCount(2);
});

test('HMV’s scale says more than was agreed: the parcel waits for the customer, whoever holds the link sees where it stands, and a yes settles it', async ({ page, context }) => {
  await open(page, 'to=us');
  await describeParcel(page);
  await seePackages(page);
  await page.locator('[data-package=priority]').click();
  // What may come later is there before the customer agrees to anything.
  await expect(page.locator('main')).toContainText('Đóng lại thùng không đủ chắc, chỉ khi phát sinh: 80.000');
  await button(page, 'Tiếp tục').click();
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, BROUGHT);
  await button(page, 'Đăng ký gửi kiện').click();
  const link = await page.getByRole('textbox', { name: 'Liên kết xem lại đơn' }).inputValue();
  await weigh(page, '2,4', 'repack');
  await expect(registration(page)).toHaveAttribute('data-registration', 'AWAITING_CUSTOMER_APPROVAL');
  await expect(page.locator('[data-weighed]')).toContainText('1.730.000');
  const guest = await context.newPage();
  await guest.goto(link, { waitUntil: 'networkidle' });
  await expect(registration(guest)).toHaveAttribute('data-registration', 'AWAITING_CUSTOMER_APPROVAL');
  await button(page, 'Đồng ý cước mới').click();
  await expect(registration(page)).toHaveAttribute('data-registration', 'PRICE_CONFIRMED');
  await guest.reload({ waitUntil: 'networkidle' });
  await expect(registration(guest)).toHaveAttribute('data-registration', 'PRICE_CONFIRMED');
  await expect(registration(guest)).toContainText('1.730.000');
});

test('goods HMV refuses stop the parcel, under any country, with the way to correct it', async ({ page }) => {
  await open(page);
  await choose(page, 'Nước khác');
  await pick(page, 'other', 'new zealand');
  await pick(page, 'vn', 'da nang');
  await field(page, 'city').fill('Auckland');
  await field(page, 'i0-kind').selectOption('excluded');
  await field(page, 'i0-name').fill('Thuốc cảm');
  await page.getByRole('radio', { name: GIFT }).click();
  for (const [id, value] of [['kg', '1'], ['l', '20'], ['w', '20'], ['h', '10']]) await field(page, id).fill(value);
  await button(page, 'Kiểm tra điều kiện').click();
  await expect(page.locator('[data-stopped]')).toBeVisible();
  await page.evaluate(() => { location.hash = 'confirm'; });
  await expect(page.locator('#parcel-order')).toHaveCount(0);
});

test('a light parcel in a large box is charged by its size, and the page shows how; what the customer chose stands through a correction', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page);
  await seePackages(page);
  await page.locator('[data-package=priority]').click();
  await button(page, 'Sửa').first().click();
  await expect(field(page, 'i0-name')).toHaveValue('Áo dài lụa');
  for (const [id, value] of [['l', '40'], ['w', '30'], ['h', '25']]) await field(page, id).fill(value);
  await seePackages(page);
  await expect(page.locator('[data-notice]')).toBeVisible();
  await expect(page.locator('[data-package=priority]')).toContainText('2.400.000');
  await expect(total(page)).toContainText('2.400.000');
  await expect(page.getByText('Cước tính cho 5 kg')).toBeVisible();
  await page.getByText('Cách tính').click();
  await expect(page.locator('main')).toContainText('6.000');
  await expect(page.locator('main')).toContainText('kiện nặng tới 5 kg vẫn cùng mức cước này');
  // That everything is listed was said of the list as it was; the rest of the order stands.
  await button(page, 'Tiếp tục').click();
  await fillOrder(page, { name: 'Nguoi Thu Mot' }, ['agree', 'goods']);
  await button(page, 'Sửa').first().click();
  await field(page, 'i0-name').fill('Áo dài và khăn');
  await seePackages(page);
  await button(page, 'Tiếp tục').click();
  await expect(order(page, 'name')).toHaveValue('Nguoi Thu Mot');
  await expect(order(page, 'agree')).toBeChecked();
  await expect(order(page, 'goods')).not.toBeChecked();
});

test('the other direction is another price: the package, the services and the total go; the goods and the places stay, and nobody has moved', async ({ page }) => {
  await open(page);
  await toOrder(page);
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, SENDER);
  await choose(page, 'Gửi về Việt Nam');
  await expect(step(page)).toHaveText('Thông tin kiện hàng');
  await expect(country(page, 'Mỹ')).toBeChecked();
  await expect(field(page, 'i0-name')).toHaveValue('Áo dài lụa');
  await expect(page.locator('main')).not.toContainText('1.750.000');
  await button(page, 'Kiểm tra điều kiện').click();
  await expect(step(page)).toHaveText('HMV kiểm tra tuyến này trước');
  await expect(page.locator('main')).not.toContainText('1.500.000');
  // Who sent from Vietnam receives there now.
  await button(page, 'Nhờ HMV kiểm tra tuyến').click();
  await expect(page.getByRole('radio', { name: 'Tôi nhận, đang ở Việt Nam' })).toBeChecked();
  await expect(order(page, 'name')).toHaveValue('Nguoi Thu Mot');
  // And back: nothing is chosen for the customer.
  await choose(page, 'Gửi từ Việt Nam');
  await seePackages(page);
  await expect(page.locator('[data-package] [role=radio][aria-checked=true], [data-package] input:checked')).toHaveCount(0);
  await expect(page.locator('[data-addon] [role=checkbox][aria-checked=true], [data-addon] input:checked')).toHaveCount(0);
  await button(page, 'Tiếp tục').click();
  await expect(step(page)).toHaveText('Chọn gói vận chuyển');
  await expect(page.getByText('Chọn một gói').first()).toBeVisible();
  // Everybody is where they were; the address in the U.S., which was no address in Vietnam, and the values are asked again.
  await page.locator('[data-package=priority]').click();
  await page.locator('[data-addon=pickup]').click();
  await button(page, 'Tiếp tục').click();
  await expect(page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' })).toBeChecked();
  for (const [name, value] of [['recipientName', 'Nguoi Thu Hai'], ['pickupStreet', '12 Duong Thu'], ['pickupWard', 'Phuong Thu'], ['street', ''], ['amount0', '']]) await expect(order(page, name)).toHaveValue(value);
});

test('Back, a reload and the other language keep the parcel and the step; what was typed of people goes with the language and never into the address', async ({ page }) => {
  await open(page, 'from=home_destination&utm_source=zalo&to=us');
  await toOrder(page);
  await order(page, 'name').fill('Nguoi Thu Mot');
  await order(page, 'phone').fill('+84 900000001');
  await order(page, 'agree').click();
  await page.goBack();
  await expect(step(page)).toHaveText('Chọn gói vận chuyển');
  await expect(total(page)).toContainText('1.750.000');
  await page.goForward();
  await expect(order(page, 'name')).toHaveValue('Nguoi Thu Mot');

  const before = new URL(page.url());
  if (isPhone(page)) await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.locator('.hmv-lang-trigger, [aria-haspopup=menu]').filter({ hasText: 'Tiếng Việt' }).click();
  await page.getByRole('menuitem', { name: /English/ }).click();
  await expect(step(page)).toHaveText('Confirm your order');
  const after = new URL(page.url());
  expect(after.pathname).toBe('/international-parcels');
  expect([after.hash, ...['from', 'utm_source', 'way', 'to'].map(name => after.searchParams.get(name))]).toEqual([before.hash, 'home_destination', 'zalo', 'out', 'us']);
  await expect(order(page, 'name')).toHaveValue('Nguoi Thu Mot');
  // An agreement is to words: it is asked again in the other language.
  await expect(order(page, 'agree')).not.toBeChecked();
  await page.reload({ waitUntil: 'networkidle' });
  await expect(page.locator('main')).toContainText('1,750,000');
  for (const secret of PRIVATE) expect(decodeURIComponent(page.url())).not.toContain(secret);
  expect(await page.evaluate(() => JSON.stringify([{ ...sessionStorage }, { ...localStorage }, document.cookie]))).not.toMatch(/Nguoi|900000001/);
});

test('a registration stands through Back, the other language and the site’s other pages, and its code is never in the address', async ({ page }) => {
  await open(page, 'way=in&to=us&as=sender');
  await field(page, 'zip').fill('77036');
  await describeParcel(page, { zip: '', kg: '5' });
  await button(page, 'Kiểm tra điều kiện').click();
  await button(page, 'Nhờ HMV kiểm tra tuyến').click();
  await expect(page.getByRole('radio', { name: 'Tôi gửi, đang ở Mỹ' })).toBeChecked();
  await fillOrder(page, { name: 'Nguoi Thu Mot', phone: '+1 5550100001' }, ['agree']);
  await button(page, 'Gửi yêu cầu kiểm tra tuyến').click();
  const code = await page.locator('[data-code]').innerText();
  const addresses = [page.url()];
  page.on('framenavigated', () => { addresses.push(page.url()); });
  await page.goBack();
  await expect(step(page)).toHaveText('HMV kiểm tra tuyến này trước');
  await page.goForward();
  await expect(page.locator('[data-code]')).toHaveText(code);
  if (isPhone(page)) await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.locator('.hmv-lang-trigger, [aria-haspopup=menu]').filter({ hasText: 'Tiếng Việt' }).click();
  await page.getByRole('menuitem', { name: /English/ }).click();
  await expect(page.locator('[data-code]')).toHaveText(code);
  await expect(registration(page)).toHaveAttribute('data-registration', 'AWAITING_ROUTE_CHECK');
  addresses.push(page.url());
  // Another page, and back to this one.
  await page.goto('/vi/logistics', { waitUntil: 'networkidle' });
  await page.goBack();
  await expect(page.locator('[data-code]')).toHaveText(code);
  addresses.push(page.url());
  expect(addresses.join(' ')).toContain('way=in&to=us&as=sender#done-1');
  expect(addresses.join(' ')).not.toMatch(/HMV-P-|Nguoi|5550100001/);
  // Its link put into the address of the page while it is open: shown again, and whoever listens after the site's own code never hears of it.
  const link = new URL(await page.locator('section[aria-labelledby=link-title] input').inputValue());
  expect(link.hash).toContain(`#${code}.`);
  await button(page, 'Register another parcel').click();
  await expect(page).not.toHaveURL(/#/);
  await page.evaluate(hash => {
    const heard = /** @type {any} */ (window).heard = [];
    for (const name of ['popstate', 'hashchange']) window.addEventListener(name, event => heard.push(location.href, /** @type {any} */ (event).newURL));
    location.hash = hash;
  }, link.hash);
  await expect(page.locator('[data-code]')).toHaveText(code);
  await expect(page).toHaveURL(/#done-1$/);
  const heard = await page.evaluate(() => /** @type {any} */ (window).heard.join(' '));
  expect(heard).toContain('way=in&to=us&as=sender#done-1');
  expect(heard).not.toContain('HMV-P-');
});

test('the answer is lost on the way: sent again, it is one registration; pressed twice, too', async ({ page }) => {
  await open(page);
  await toOrder(page);
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, SENDER);
  /** @type {string[]} */
  const codes = [];
  /** @type {any[]} */
  const bodies = [];
  await page.route(`**${REGISTER}*`, async route => {
    if (route.request().method() !== 'POST') return route.continue();
    bodies.push(route.request().postDataJSON());
    // The server records it; the customer never hears of it the first time.
    const answer = await route.fetch();
    codes.push((await answer.json()).reference);
    return bodies.length === 1 ? route.abort('connectionreset') : route.fulfill({ response: answer });
  });
  await button(page, 'Đăng ký gửi kiện').click();
  await expect(page.locator('#parcel-order [data-intake]').first()).toBeVisible();
  await expect(order(page, 'street')).toHaveValue('1 Example St');
  await button(page, 'Đăng ký gửi kiện').dblclick();
  await expect(page.locator('[data-code]')).toHaveText(CODE);
  expect(new Set(codes).size).toBe(1);
  expect(new Set(bodies.map(body => body.idempotencyKey)).size).toBe(1);
  // The browser says what was shown; it never says what it costs.
  expect(Object.keys(bodies[0]).sort()).toEqual(['choice', 'context', 'from', 'idempotencyKey', 'locale', 'order', 'parcel', 'seen', 'service', 'viewKey'].sort());
});

for (const refusal of ['quoteExpired', 'quoteChanged']) {
  test(`the price is no longer the one on the screen (${refusal}): the customer sees the new one and says yes again`, async ({ page }) => {
    await open(page);
    await toOrder(page);
    await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
    await fillOrder(page, SENDER);
    await page.route(`**${REGISTER}*`, route => route.fulfill({ status: 400, json: { error: 'invalid', fields: [refusal] } }), { times: 1 });
    await button(page, 'Đăng ký gửi kiện').click();
    await expect(step(page)).toHaveText('Chọn gói vận chuyển');
    await expect(page.locator('[data-notice]')).toBeVisible();
    await button(page, 'Tiếp tục').click();
    await expect(order(page, 'street')).toHaveValue('1 Example St');
    await button(page, 'Đăng ký gửi kiện').click();
    await expect(page.locator('[data-code]')).toHaveText(CODE);
  });
}

test('no price for now: the page says so and asks again, with everything still there', async ({ page }) => {
  await page.route('**/api/parcel-quote*', route => route.abort('internetdisconnected'));
  await open(page, 'to=us');
  await describeParcel(page);
  await button(page, 'Xem gói vận chuyển').click();
  await expect(page.locator('[data-quote=failed]')).toBeVisible();
  await page.unroute('**/api/parcel-quote*');
  await page.locator('[data-quote=failed]').getByRole('button').click();
  await expect(page.locator('[data-package]')).toHaveCount(3);
});

test('after Tết: no wrapping for it and no campaign, and the way in from HMV Global Logistics and the services menu stays', async ({ page }) => {
  await page.goto('/vi/logistics', { waitUntil: 'networkidle' });
  await expect(page.locator('[data-service=express] a')).toHaveAttribute('href', `${VI}?from=logistics`);
  if (isPhone(page)) await page.getByRole('button', { name: 'Mở menu' }).click();
  await page.getByRole('button', { name: 'Dịch vụ', exact: true }).click();
  await (isPhone(page) ? page.getByRole('button', { name: 'Logistics', exact: true }) : page.getByRole('menuitem', { name: 'Logistics', exact: true })).click();
  await (isPhone(page) ? page.getByRole('navigation').getByRole('link', { name: 'Gửi hàng quốc tế', exact: true }) : page.getByRole('menuitem', { name: 'Gửi hàng quốc tế', exact: true })).click();
  await expect(page).toHaveURL(`${VI}?from=menu&way=out`);
  await page.goto(`${VI}?at=2027-02-20T09:00&to=us`, { waitUntil: 'networkidle' });
  await expect(page.locator('main')).not.toContainText(/Tết/);
  await describeParcel(page);
  await seePackages(page);
  await expect(page.locator('[data-addon]')).toHaveCount(2);
  await expect(page.locator('[data-addon=giftWrap]')).toHaveCount(0);
});

test('a parcel to Vietnam is in the campaign too, and no date is promised for it; after Tết the page is the ordinary service, both ways', async ({ page }) => {
  // A schedule to be confirmed is said of a lane HMV supplies alone: of any other there may never be one.
  for (const [way, line] of [['in', 'HMV chưa xác nhận tuyến này.'], ['out', 'Lịch và hạn giao kiện chờ xác nhận.']]) {
    await open(page, `way=${way}&to=us`);
    await expect(page.locator('[data-season]')).toHaveText('Gửi Tết Việt, gần nhau hơn.');
    await expect(page.locator('[data-lane]')).toContainText(line);
    await expect(page.locator('main')).not.toContainText(/trước Tết|kịp Tết/);
    await page.goto(`${VI}?at=2027-02-06T00:00&way=${way}&to=us`, { waitUntil: 'networkidle' });
    await expect(button(page, way === 'out' ? 'Xem gói vận chuyển' : 'Kiểm tra điều kiện')).toBeVisible();
    await expect(page.locator('main')).not.toContainText(/Tết|Lịch và hạn giao kiện/);
  }
});

test('a postal code far from everything costs more, said as a line of its own before the customer goes on', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page, { zip: '82190' });
  await seePackages(page);
  await page.locator('[data-package=economy]').click();
  await expect(total(page)).toContainText('1.300.000');
  await expect(page.locator('main')).toContainText('Phụ phí vùng xa');
});

test('a size that is not known is never taken for nothing: HMV looks first', async ({ page }) => {
  await open(page, 'to=us');
  await describeParcel(page, { kg: '', size: ['', '', ''] });
  await button(page, 'Xem gói vận chuyển').click();
  await expect(step(page)).toHaveText('Thông tin kiện hàng');
  await expect(field(page, 'kg')).toBeFocused();
  await page.locator('#parcel-unsized').click();
  await page.locator('main form button[type=submit]').click();
  await expect(step(page)).toHaveText('HMV xem kiện này trước khi báo giá');
  await expect(total(page)).toHaveText('Chờ HMV báo giá');
});

const WORDS = {
  vi: { page: VI, gift: GIFT, next: 'Tiếp tục', sender: 'Tôi gửi, đang ở Việt Nam', register: 'Đăng ký gửi kiện', weigh: 'Cân thử' },
  en: { page: '/international-parcels', gift: 'A gift, nobody pays for it', next: 'Continue', sender: 'I am sending it, in Vietnam', register: 'Register this parcel', weigh: 'Weigh it' },
};
for (const [lang, words] of Object.entries(WORDS)) {
  test(`every step at every width, in ${lang}: nothing runs out of the page; on a phone the total stays in sight`, async ({ page }) => {
    test.setTimeout(90_000);
    const check = async name => {
      const size = page.viewportSize();
      for (const width of [320, 390, 640, 768, 1024, 1440]) {
        await page.setViewportSize({ width, height: 760 });
        expect(await overflow(page), `${name} at ${width}px`).toBeLessThanOrEqual(0);
      }
      await page.setViewportSize(size);
    };
    const see = page.locator('main form button[type=submit]');
    await page.goto(`${words.page}?${SEASON}&to=us`, { waitUntil: 'networkidle' });
    // Letters and words as far apart as a reader may set them (WCAG 1.4.12); another phone's own letters are wider than this computer's too.
    await page.addStyleTag({ content: '* { letter-spacing: 0.12em !important; word-spacing: 0.16em !important }' });
    await check('empty');
    await see.click();
    await check('with its errors');
    await describeParcel(page, { purpose: words.gift });
    await see.click();
    await page.locator('[data-package=premium]').click();
    await check('a package HMV quotes');
    await page.locator('[data-package=priority]').click();
    await page.locator('[data-addon=pickup]').click();
    await check('packages');
    await page.locator('[data-addon=pickup]').click();
    await page.setViewportSize({ width: 390, height: 760 });
    for (const place of ['[data-package=economy]', '[data-addon=pickup]', '[data-addon=giftWrap]', '[data-bar]']) {
      await page.locator(place).scrollIntoViewIfNeeded();
      await expect(page.locator('[data-bar]')).toBeInViewport({ ratio: 1 });
    }
    await button(page, words.next).click();
    await button(page, words.register).click();
    await check('the order with its errors');
    await page.getByRole('radio', { name: words.sender }).click();
    await fillOrder(page, BROUGHT);
    await button(page, words.register).click();
    await expect(page.locator('[data-code]')).toBeVisible();
    await check('registered');
    await weigh(page, '2,4', 'repack', words.weigh);
    await check('weighed, with its question');
  });
}

test('another parcel to the same people: they and their places are there, the goods and every agreement are asked again', async ({ page }) => {
  await open(page);
  await toOrder(page);
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, SENDER);
  await button(page, 'Đăng ký gửi kiện').click();
  const first = await page.locator('[data-code]').innerText();
  await button(page, 'Đăng ký thêm kiện').click();
  await expect(step(page)).toHaveText('Thông tin kiện hàng');
  await expect(field(page, 'zip')).toHaveValue('92683');
  await expect(field(page, 'i0-name')).toHaveValue('');
  await expect(field(page, 'kg')).toHaveValue('');
  await describeParcel(page, { kg: '3' });
  await seePackages(page);
  await page.locator('[data-package=economy]').click();
  await button(page, 'Tiếp tục').click();
  await expect(order(page, 'recipientName')).toHaveValue('Nguoi Thu Hai');
  for (const name of ['agree', 'people', 'goods']) await expect(order(page, name)).not.toBeChecked();
  await fillOrder(page, { amount0: '500.000' });
  await button(page, 'Đăng ký gửi kiện').click();
  await expect(page.locator('[data-code]')).toHaveText(CODE);
  await expect(page.locator('[data-code]')).not.toHaveText(first);
});

test('the funnel is counted once, by direction and country, with nothing of the parcel or its people; a registration is no lead, a test record is neither', async ({ page }) => {
  await open(page);
  await toOrder(page);
  await page.goBack();
  await expect(step(page)).toHaveText('Chọn gói vận chuyển');
  await page.goForward();
  await page.getByRole('radio', { name: 'Tôi gửi, đang ở Việt Nam' }).click();
  await fillOrder(page, SENDER);
  const events = () => page.evaluate(() => /** @type {any} */ (window).dataLayer.filter(({ event }) => /^(parcel_|generate_lead)/.test(event)));
  const about = { way: 'out', country: 'us', locale: 'vi' };
  const funnel = [
    { event: 'parcel_price_view', ...about, outcome: 'priced' },
    { event: 'parcel_package_select', ...about, package: 'priority' },
    { event: 'parcel_service_add', ...about, service: 'pickup' },
    { event: 'parcel_service_add', ...about, service: 'gift_wrap' },
  ];
  expect(await events()).toEqual(funnel);
  // As the public site would answer: a record that is no test.
  await page.route(`**${REGISTER}*`, route => (route.request().method() === 'POST' ? route.fulfill({ status: 201, json: { reference: 'HMV-P-2027-ABC234' } }) : route.fulfill({ status: 404, json: {} })));
  await button(page, 'Đăng ký gửi kiện').click();
  await expect(registration(page)).toBeVisible();
  expect(await events()).toEqual([...funnel, { event: 'parcel_registration', ...about, package: 'priority' }]);
});

test('without a mouse: the first two steps by the keyboard alone, and what is wrong is where the focus goes', async ({ page }) => {
  await open(page, 'to=us');
  await button(page, 'Xem gói vận chuyển').focus();
  await page.keyboard.press('Enter');
  await expect(field(page, 'vn')).toBeFocused();
  await expect(field(page, 'vn')).toHaveAttribute('aria-describedby', /error/);
  await page.keyboard.type('can tho');
  // Three areas of today go by that name: Enter settles none of them, a choice does.
  await page.keyboard.press('Enter');
  await expect(field(page, 'vn')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(field(page, 'vn')).toHaveValue('Cần Thơ');
  // To the other fields in the order they are read.
  const reach = async name => {
    for (let i = 0; i < 24 && !(await field(page, name).evaluate(node => node === document.activeElement)); i++) await page.keyboard.press('Tab');
    await expect(field(page, name)).toBeFocused();
  };
  await reach('zip');
  await page.keyboard.type('77036');
  await reach('i0-kind');
  await page.keyboard.type('Qu');
  await reach('i0-name');
  await page.keyboard.type('Áo dài');
  await reach('purpose');
  await page.keyboard.press('Space');
  for (const [name, value] of [['kg', '2'], ['l', '30'], ['w', '20'], ['h', '20']]) {
    await reach(name);
    await page.keyboard.type(value);
  }
  await page.keyboard.press('Enter');
  // The reader goes on from the heading of the new step.
  await expect(step(page)).toHaveText('Chọn gói vận chuyển');
  await expect(step(page)).toBeFocused();
  for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement?.closest('[data-package]') !== null)); i++) await page.keyboard.press('Tab');
  await page.keyboard.press('Space');
  await expect(page.locator('[data-package] [aria-checked=true], [data-package] input:checked')).toHaveCount(1);
  // As long as a finger holds a key: the choice follows the focus while the arrow is down.
  await page.keyboard.press('ArrowDown', { delay: 80 });
  await expect(page.locator('[data-package=priority]').locator('[aria-checked=true], input:checked')).toHaveCount(1);
  await expect(total(page)).toContainText('1.500.000');
});
