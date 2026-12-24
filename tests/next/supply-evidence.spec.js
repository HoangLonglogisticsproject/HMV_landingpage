// @ts-check
import { test, expect } from '../support/e2e.js';
import { tags } from './html.js';

/**
 * The cassava supply evidence (data/cassava/cassavaEvidence.js) in the server HTML of the EN, VI and Chinese cassava pages,
 * the procurement page in each (views/products/cassava/CassavaProcurement): the same photographs, each language's copy, alt
 * text and captions, between why HMV and the quality results, lazy and sized. The copy is written out here: these are the exact strings the pages must serve.
 */
const PAGES = { en: '/products/dried-cassava-chips', vi: '/vi/san-pham/san-lat-kho', zh: '/zh-cn/cassava-chips' };
const COPY = {
  en: {
    title: 'Real supply evidence',
    alt: [
      'A large pile of dried cassava chips under a steel roof, a handful of chips held in the foreground',
      'An open shipping container loaded with dried cassava chips, sacks stacked at the door',
      'Close-up of dried cassava chips, white flesh and brown peel',
    ],
    captions: ['Bulk dried cassava chips — real supply evidence', 'Container loading and shipment preparation', 'Dried cassava chips — product detail'],
    zoom: 'View larger image',
    close: 'Close image preview',
  },
  vi: {
    title: 'Hình ảnh nguồn hàng thực tế',
    alt: [
      'Đống sắn lát khô lớn dưới mái kèo thép, phía trước là một nắm sắn lát cầm trên tay',
      'Container mở cửa đã đóng sắn lát khô, các bao xếp ở cửa container',
      'Cận cảnh sắn lát khô, phần thịt trắng và vỏ nâu',
    ],
    captions: ['Sắn lát khô số lượng lớn — hình ảnh nguồn hàng thực tế', 'Đóng hàng và chuẩn bị container', 'Cận cảnh sắn lát khô'],
    zoom: 'Phóng to ảnh',
    close: 'Đóng ảnh phóng to',
  },
  zh: {
    title: '集货与出运实景',
    alt: ['钢结构屋顶下的大堆木薯干片，前景是手中的一把木薯干片', '已装入木薯干片的敞开集装箱，箱门处码放编织袋', '木薯干片特写，白色切面与褐色外皮'],
    captions: ['集货仓储与堆放', '装柜及出运准备', '木薯干片原料近景'],
    zoom: '查看大图',
    close: '关闭大图',
  },
};
const get = async (request, path) => {
  const res = await request.get(path, { maxRedirects: 0 });
  expect(res.status(), path).toBe(200);
  return res.text();
};
const FILES = ['cassava-bulk-stock.webp', 'cassava-container-loading.webp', 'dried-cassava-chips-detail.webp'];
// The file behind a next/image URL, without its build hash.
const asset = src => new URL(src, 'http://x').searchParams.get('url')?.split('/').pop()?.replace(/\.[\w-]{8,}\./, '.');

test('EN, VI and Chinese cassava pages: the same photographs, with their language\'s copy, alt text and captions', async ({ request }) => {
  const files = {};
  for (const [lang, path] of Object.entries(PAGES)) {
    const html = await get(request, path);
    // What HMV organizes (why HMV), the photographs, then the quality results.
    const [buyer, start, quality] = ['id="why-hmv"', 'id="supply-evidence"', 'id="quality"'].map(s => html.indexOf(s));
    expect(buyer, lang).toBeGreaterThan(0);
    expect(start, lang).toBeGreaterThan(buyer);
    expect(quality, lang).toBeGreaterThan(start);
    const evidence = html.slice(start, quality);
    // The heading carries its id, for the section's aria-labelledby.
    expect([...evidence.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/g)].map(m => m[1]), lang).toEqual([COPY[lang].title.replace("'", '&#x27;')]);
    // The film's local poster first (decorative: its button names it), then the three photographs.
    const [poster, ...photos] = tags(evidence, 'img');
    expect([poster.alt, poster.src.includes('cassava-supply-evidence-poster') || decodeURIComponent(poster.src).includes('cassava-supply-evidence-poster')], lang).toEqual(['', true]);
    const images = [poster, ...photos];
    expect(photos.map(i => i.alt), lang).toEqual(COPY[lang].alt);
    expect([...evidence.matchAll(/<figcaption\b[^>]*>(.*?)<\/figcaption>/g)].map(m => m[1]), lang).toEqual(COPY[lang].captions);
    // Each photograph is the button that opens it larger (components/common/Lightbox ZoomTrigger).
    const frames = tags(evidence, 'button').filter(b => b.class?.split(' ').includes('supply-evidence-frame'));
    expect(frames.map(b => [b.type, b.title]), lang).toEqual(FILES.map(() => ['button', COPY[lang].zoom]));
    // Sized, lazy and never prioritized: the hero keeps the bandwidth.
    for (const img of images) {
      expect(Number(img.width) * Number(img.height), img.alt).toBeGreaterThan(0);
      expect(img.loading, img.alt).toBe('lazy');
      expect(img.fetchpriority, img.alt).toBeUndefined();
      expect(img.sizes, img.alt).toMatch(/^\(max-width: \d+px\) calc\(100vw - \d+px\)/);
    }
    files[lang] = photos.map(i => asset(i.src));
    // No preload of an evidence photograph.
    expect(tags(html, 'link').filter(l => l.rel === 'preload' && /cassava-(bulk|container)|dried-cassava/.test(l.imagesrcset ?? l.href ?? ''))).toEqual([]);
  }
  expect(files.en).toEqual(FILES);
  expect(files.vi).toEqual(files.en);
  expect(files.zh).toEqual(files.en);
});

// The home page lists the cassava buyer guides (HMV Insights), whose cards show two of the photographs: there, only the
// gallery is checked.
test('no other page shows the supply evidence or its photographs', async ({ request }) => {
  for (const path of ['/', '/products/passion-fruit', '/vi/san-pham/chanh-day', '/products/bananas', '/products/tapioca-starch', '/trade-solutions']) {
    const html = await get(request, path);
    expect(html, path).not.toContain('supply-evidence');
    if (path !== '/') expect(html, path).not.toMatch(/cassava-bulk-stock|cassava-container-loading|dried-cassava-chips-detail/);
  }
});

/** The dialog has finished opening: it has its size, and hears a press outside (not yet in its first milliseconds). */
const opened = dialog => dialog.evaluate(el => Promise.all(el.getAnimations().map(a => a.finished)));

// The lightbox (features/cassava/SupplyEvidencePreview): the production file whole, never an original.
test('each photograph opens larger, the same optimized file with its caption, and closes by Escape, button or backdrop', async ({ page }) => {
  const requests = [];
  page.on('request', r => requests.push(r.url()));
  for (const [lang, path] of Object.entries(PAGES)) {
    await page.goto(path);
    const frames = page.locator('#supply-evidence .supply-evidence-frame');
    await expect(frames).toHaveCount(FILES.length);
    const dialog = page.getByRole('dialog');
    for (const [i, file] of FILES.entries()) {
      await frames.nth(i).click();
      await expect(dialog, `${lang} ${file}`).toHaveAccessibleName(COPY[lang].captions[i]);
      await expect(dialog.locator('figcaption')).toHaveText(COPY[lang].captions[i]);
      const img = dialog.locator('img');
      await expect(img).toHaveAttribute('alt', COPY[lang].alt[i]);
      expect(asset(await img.getAttribute('src'))).toBe(file);
      // Whole and inside the viewport, once it has zoomed in.
      await expect(img).toHaveCSS('object-fit', 'contain');
      await opened(dialog);
      const box = await img.boundingBox();
      const view = page.viewportSize();
      expect(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= (view?.width ?? 0) && box.y + box.height <= (view?.height ?? 0), file).toBe(true);
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(frames.nth(i)).toBeFocused();
    }
    // The keyboard opens it too; the close button and the backdrop close it.
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    // The focused close button is inside the dialog, with the photograph and its caption.
    await expect(dialog.getByRole('button', { name: COPY[lang].close })).toBeFocused();
    await dialog.getByRole('button', { name: COPY[lang].close }).click();
    await expect(dialog).toBeHidden();
    await expect(frames.last()).toBeFocused();
    await page.keyboard.press(' ');
    await expect(dialog).toBeVisible();
    await opened(dialog);
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();
  }
  expect(requests.filter(url => /\.jpe?g/i.test(decodeURIComponent(url)))).toEqual([]);
});

// The modal dialog (components/ui/dialog): focus stays inside it, and what is behind is hidden from assistive technology.
test('the open preview is modal: Tab and Shift+Tab stay in it, the page behind is out of reach; Escape gives focus back', async ({ page }) => {
  await page.goto(PAGES.en);
  const frames = page.locator('#supply-evidence .supply-evidence-frame');
  await frames.nth(1).focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  // By role: only what assistive technology is given.
  await expect(page.locator('#supply-evidence').getByRole('button')).toHaveCount(0);
  const close = dialog.getByRole('button', { name: COPY.en.close });
  await expect(close).toBeFocused();
  const focusInside = () => dialog.evaluate(d => d.contains(document.activeElement));
  for (const keys of ['Tab', 'Shift+Tab', 'Tab', 'Shift+Tab']) {
    await page.keyboard.press(keys);
    expect(await focusInside(), keys).toBe(true);
  }
  // The photographs behind cannot take focus while it is open, nor can a click reach the page.
  await frames.first().evaluate(el => el.focus());
  expect(await focusInside()).toBe(true);
  expect(await page.locator('body').evaluate(el => getComputedStyle(el).pointerEvents)).toBe('none');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(frames.nth(1)).toBeFocused();
});
