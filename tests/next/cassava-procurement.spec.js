// @ts-check
import { test, expect } from '../support/e2e.js';
import { abs, head, tags } from './html.js';

/**
 * The EN/VI dried cassava chips page: the cassava procurement page of the Chinese and Korean pages
 * (views/products/cassava/CassavaProcurement) in the site's chrome, its calls to action the HMV Trade Desk. Its overflow from
 * 1440 to 375 px is checked in cassava-scoped.desktop.spec.js, its photographs in supply-evidence.spec.js, its hreflang
 * set and sitemap entry with every URL in next.spec.js. The copy is written out here: these are the exact strings the
 * pages must serve.
 */
const PAGES = {
  en: {
    path: '/products/dried-cassava-chips',
    title: 'Dried Cassava Chips Supplier in Vietnam | HMV Global',
    h1: 'Bulk Dried Cassava Chips Supply Managed by HMV Global',
    headings: [
      'Cassava chips for feed, starch and bioethanol', 'Why buyers work with HMV', 'Real supply evidence', 'Quality reference',
      'Supply network', 'New Opportunities in Dried Cassava Chips Sourcing', 'Supply workflow', 'Frequently asked questions', 'Build Your Cassava Supply Plan with HMV',
    ],
    strip: 'On this page',
    evidence: ['Third-party laboratory analysis', 'How to read this sample result'],
    copy: [
      'Laboratory', 'Intertek Vietnam', 'Analysis date', 'October 2026', 'Analysed', 'Submitted sample',
      'Request Product Quality Information', 'HMV shares the detailed test analysis with interested buyers on request.',
      'HMV GLOBAL · AGRICULTURAL SOURCING & SUPPLY CHAIN PARTNER', 'as a sourcing and supply-chain partner, not as the manufacturer, and owns no facility here',
      'Not a fixed specification for every lot or shipment.',
      'Source: Intertek Vietnam analysis of a submitted sample, October 2026. The reported values apply to the analyzed sample.',
      'The volume for your order is confirmed in the supply proposal and contract.',
      'Is the 71.1% starch result a fixed specification?',
      'No. 71.1% is the result of one sample analysed by Intertek, not a fixed specification for every shipment.',
      'Looking for tapioca starch? It is a separate product.',
      // The confirmed product: unpeeled, sun-dried, not mechanically dried.
      'HMV Global supplies unpeeled, sun-dried cassava chips for industrial buyers.', 'Unpeeled, sun-dried', 'What exactly is HMV’s dried cassava chips product?',
      'dried naturally in sunlight, not mechanically dried',
      // The market module: national statistics with their period and source.
      '2026 DRIED CASSAVA CHIPS MARKET INSIGHT', '43.39%', '924,460 MT', 'Jan–Sep 2026', 'Dried cassava chips only (HS 07141020), national trade statistics, not HMV figures.',
      'Read the Market Analysis', 'Discuss Your Dried Cassava Chips Requirements',
    ],
    hero: 'Build Your Cassava Supply Plan with HMV',
    closing: 'Send your requirement to HMV',
    desk: { destination: 'Delivery destination', volume: 'Expected volume', request: 'Request Quotation', company: 'Company', email: 'Business email', consent: 'HMV may process this inquiry and reply to me.', send: 'Send Request' },
  },
  vi: {
    path: '/vi/san-pham/san-lat-kho',
    title: 'Nhà cung cấp sắn lát khô B2B tại Việt Nam | HMV Global',
    h1: 'Nguồn cung sắn lát khô số lượng lớn do HMV Global điều phối',
    headings: [
      'Sắn lát cho thức ăn chăn nuôi, tinh bột và bioethanol', 'Vì sao người mua chọn HMV', 'Hình ảnh nguồn hàng thực tế',
      'Tham chiếu chất lượng', 'Mạng lưới cung ứng', 'Cơ hội mới trong chuỗi cung ứng sắn lát khô', 'Quy trình cung ứng', 'Câu hỏi thường gặp',
      'Xây dựng phương án cung ứng sắn lát cùng HMV',
    ],
    strip: 'Trên trang này',
    evidence: ['Phân tích phòng thí nghiệm bên thứ ba', 'Cách hiểu kết quả mẫu này'],
    copy: [
      'Phòng thí nghiệm', 'Intertek Việt Nam', 'Thời điểm phân tích', 'tháng 10 năm 2026', 'Đối tượng phân tích',
      'Yêu cầu thông tin chất lượng sản phẩm', 'HMV chia sẻ bản phân tích chi tiết với người mua quan tâm khi có yêu cầu.',
      'HMV GLOBAL · ĐỐI TÁC NGUỒN CUNG & CHUỖI CUNG ỨNG NÔNG SẢN', 'với vai trò đối tác nguồn cung và chuỗi cung ứng, không phải nhà sản xuất, và không sở hữu cơ sở nào tại đây',
      'Mẫu gửi phân tích', 'Third-party laboratory analysis', 'Không phải thông số cố định cho mọi lô hàng.',
      'Nguồn: Intertek Việt Nam phân tích một mẫu gửi kiểm, tháng 10 năm 2026. Các giá trị áp dụng cho mẫu được phân tích.',
      'Sản lượng cho đơn hàng của bạn được xác nhận trong phương án cung ứng và hợp đồng.',
      'Kết quả tinh bột 71,1% có phải thông số cố định không?',
      'Không. 71,1% là kết quả của một mẫu do Intertek phân tích, không phải thông số cố định cho mọi lô hàng.',
      'Bạn cần tinh bột sắn? Đó là một sản phẩm riêng.',
      'HMV Global cung ứng sắn lát khô chưa bóc vỏ, được thái lát và phơi nắng tự nhiên', 'Chưa bóc vỏ, phơi nắng tự nhiên', 'Sắn lát khô của HMV cụ thể là sản phẩm gì?',
      'THỊ TRƯỜNG SẮN LÁT KHÔ 2026', '43,39%', '924.460 tấn', '9T/2026', 'Chỉ tính sắn lát khô (HS 07141020), số liệu thương mại quốc gia, không phải số liệu của HMV.',
      'Xem phân tích thị trường', 'Trao đổi nhu cầu thu mua sắn lát khô',
    ],
    hero: 'Xây dựng phương án cung ứng sắn lát cùng HMV',
    closing: 'Gửi yêu cầu thu mua cho HMV',
    desk: { destination: 'Nơi giao hàng', volume: 'Sản lượng dự kiến', request: 'Yêu cầu báo giá', company: 'Công ty', email: 'Email doanh nghiệp', consent: 'Tôi đồng ý để HMV xử lý và phản hồi yêu cầu.', send: 'Gửi yêu cầu' },
  },
};
const SECTIONS = ['overview', 'applications', 'why-hmv', 'supply-evidence', 'quality', 'capability', 'market', 'workflow', 'faq', 'rfq'];
// One submitted sample analysed by Intertek: no certification or guarantee of the product, the supplier or a shipment.
// No network figure (a volume per month, a delivery region) until each is evidenced.
const CLAIMS = /certif|guarant|accredit|chứng nhận|bảo đảm|đảm bảo/i;
const FIGURES = /\d[\d,.]*\s*(MT|containers|tấn|container)\/(month|tháng)|Guangxi|Quảng Tây/;

const get = async (request, path) => {
  const res = await request.get(path, { maxRedirects: 0 });
  expect(res.status(), path).toBe(200);
  return res.text();
};
const text = html => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&#x27;/g, "'");

for (const [lang, p] of Object.entries(PAGES)) {
  test(`${lang} server HTML: the procurement page in the site's chrome; one h1, an h2 per section, the FAQ answers`, async ({ request }) => {
    const html = await get(request, p.path);
    const h = head(html);
    expect([h.lang, h.title, h.h1, h.canonical]).toEqual([lang, p.title, p.h1, abs(p.path)]);
    expect(html.match(/<h1\b/g)).toHaveLength(1);
    // The site's navigation and footer, not the page-scoped chrome of the Chinese and Korean pages.
    expect(html).toContain('id="services-menu"');
    expect(html).toContain('data-site-footer');
    expect(html).not.toMatch(/scoped-nav|scoped-footer/);
    // Each section labelled by its own heading, in page order.
    const sections = tags(html, 'section').filter(s => SECTIONS.includes(s.id));
    expect(sections.map(s => s.id)).toEqual(SECTIONS);
    for (const s of sections) expect(html, s.id).toMatch(new RegExp(`<h[12] id="${s['aria-labelledby']}"`));
    const headings = sections.slice(1).map(s => text(html.match(new RegExp(`<h2 id="${s['aria-labelledby']}"[^>]*>([\\s\\S]*?)</h2>`))?.[1] ?? ''));
    expect(headings).toEqual(p.headings);
    // The strip below the hero: real links to each section, in page order.
    const strip = html.slice(html.indexOf(`aria-label="${p.strip}"`), html.indexOf('id="applications"'));
    expect([...strip.matchAll(/href="#([\w-]+)"/g)].map(m => m[1])).toEqual(['overview', 'applications', 'supply-evidence', 'quality', 'capability', 'workflow', 'faq']);
    // Closed disclosure widgets whose answers are server-rendered, crawlable text; no FAQ structured data.
    expect(html.match(/<details\b/g)).toHaveLength(7);
    expect(html).not.toMatch(/<details[^>]*\bopen\b/);
    expect(html).not.toContain('FAQPage');
    const body = text(html);
    for (const copy of p.copy) expect(body, copy).toContain(copy);
  });

  test(`${lang} server HTML: quality reference, key results, then the third-party evidence; no report button; no certification claim`, async ({ request }) => {
    const html = await get(request, p.path);
    const quality = html.slice(html.indexOf('<section id="quality"'), html.indexOf('<section id="capability"'));
    const order = ['<dl', '<table', `>${p.evidence[0]}</h3>`, `>${p.evidence[1]}</h4>`].map(s => quality.indexOf(s));
    expect(order.every(at => at > 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(quality).toContain('<aside aria-labelledby="quality-evidence-title"');
    // No public document: nothing to open or download. The one button asks HMV for the detailed analysis (the Trade Desk).
    expect(quality).not.toMatch(/<(a|dialog|img)\b/);
    expect(quality.match(/<button\b/g)).toHaveLength(1);
    expect(quality).not.toMatch(/AGRIVIETNAM|\.pdf/);
    expect(text(html)).not.toMatch(CLAIMS);
    expect(text(html)).not.toMatch(FIGURES);
    // No legacy RFQ form or email draft on this page: its calls to action are the Trade Desk.
    expect(html).not.toMatch(/<form\b|name="product"/);
  });

  test(`${lang} a section link lands its heading below the sticky header`, async ({ page }) => {
    await page.goto(p.path);
    await page.locator(`nav[aria-label="${p.strip}"] a[href="#quality"]`).click();
    await expect(page).toHaveURL(/#quality$/);
    // The site's sticky bar (Navigation, --site-header-height).
    const header = await page.locator('.site-nav').first().boundingBox();
    await expect.poll(async () => (await page.locator('#quality h2').boundingBox())?.y ?? -1).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
  });
}

// Both calls to action open the HMV Trade Desk in the page's language with dried cassava chips; the inquiry carries
// this page (intercepted: nothing is sent). EN from the hero, VI from the closing call to action.
for (const [lang, at] of [['en', 'hero'], ['vi', 'rfq']]) {
  test(`${lang} the ${at} call to action sends a dried cassava chips inquiry with source ${lang}_${at} and this landing page`, async ({ page }) => {
    const p = PAGES[lang];
    let posted;
    await page.route('**/api/inquiry', async route => {
      posted = route.request().postDataJSON();
      await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ reference: 'HMV-2026-7KQ4XM' }) });
    });
    await page.goto(p.path);
    await page.locator(`#${at === 'hero' ? 'overview' : 'rfq'}`).getByRole('button', { name: at === 'hero' ? p.hero : p.closing }).click();
    const desk = page.getByRole('dialog', { name: 'HMV Trade Desk' });
    await expect(desk).toHaveAttribute('lang', lang);
    for (const [label, value] of [[p.desk.destination, 'Chennai, India'], [p.desk.volume, '2000']]) {
      const input = desk.getByLabel(label, { exact: true });
      await input.fill(value);
      await input.press('Enter');
    }
    await desk.getByRole('button', { name: p.desk.request }).click();
    await desk.getByLabel(p.desk.company).fill('Example Feed Co.');
    await desk.getByLabel(p.desk.email).fill('buyer@example.com');
    await desk.getByLabel(p.desk.consent).check();
    await desk.getByRole('button', { name: p.desk.send }).click();
    await expect(desk).toContainText('HMV-2026-7KQ4XM');
    expect(posted).toMatchObject({ product: 'dried-cassava-chips', destination: 'Chennai, India' });
    expect(posted.context).toMatchObject({ page: p.path, landingPage: p.path });
    const events = await page.evaluate(() => /** @type {any} */ (window).dataLayer ?? []);
    expect(events).toContainEqual({ event: 'trade_desk_open', source: `${lang}_${at}`, product: 'dried-cassava-chips', locale: lang });
  });
}
