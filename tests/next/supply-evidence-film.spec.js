// @ts-check
import { test, expect } from '@playwright/test';
import { head } from './html.js';

/**
 * The HMV Supply Evidence film (data/cassavaFilm.js, features/cassava-supply-evidence/SupplyEvidenceFilm) in the Real supply
 * evidence section of the four cassava pages. A click-to-play facade: nothing from YouTube loads until the buyer asks for the
 * film; then one privacy-enhanced iframe takes the poster's place in the same 16:9 frame, a chapter reloads that player at its
 * second, and the page stays whole where YouTube cannot be reached. The YouTube answers are stubbed here so the suite does not
 * depend on the network (the player itself was checked against the real service by hand: the report of PR #51); what is
 * asserted is what the page asks for, from where, and with which Referer.
 */
const PAGES = [
  { lang: 'en', path: '/products/dried-cassava-chips', hl: 'en' },
  { lang: 'vi', path: '/vi/san-pham/san-lat-kho', hl: 'vi' },
  { lang: 'zh', path: '/zh-cn/cassava-chips', hl: 'zh-CN' },
  { lang: 'ko', path: '/ko/tapioca-chips', hl: 'ko' },
];
// The owner's words, written out: these are the exact strings the pages must serve.
const COPY = {
  en: { eyebrow: 'HMV SUPPLY EVIDENCE / EPISODE 01', title: 'From sun-drying to bulk supply', watch: 'Watch the film', youtube: 'Watch on YouTube', meta: 'Actual footage · Natural on-site sound', chapters: ['Natural sun-drying', 'Bulk consolidation', 'Warehouse handling', 'Product characteristics'] },
  vi: { eyebrow: 'HMV SUPPLY EVIDENCE / TẬP 01', title: 'Từ phơi nắng tự nhiên đến tập kết nguồn hàng', watch: 'Xem video', youtube: 'Xem trên YouTube', meta: 'Tư liệu thực tế · Âm thanh hiện trường', chapters: ['Phơi nắng tự nhiên', 'Tập kết nguồn hàng', 'Xử lý hàng trong kho', 'Đặc điểm sản phẩm'] },
  zh: { eyebrow: 'HMV SUPPLY EVIDENCE / 第 01 集', title: '从自然日晒到大宗集货', watch: '观看视频', youtube: '在 YouTube 观看', meta: '实拍素材 · 现场原声', chapters: ['自然日晒', '大宗集货', '仓库作业', '产品特征'] },
  ko: { eyebrow: 'HMV SUPPLY EVIDENCE / 1편', title: '자연 건조부터 대량 공급까지', watch: '영상 보기', youtube: 'YouTube에서 보기', meta: '실제 촬영 영상 · 현장 음향', chapters: ['햇볕 자연 건조', '대량 집하', '창고 취급', '제품 특성'] },
};
const WATCH = 'https://www.youtube.com/watch?v=oZl03QiNxLE';
const EMBED = 'https://www.youtube-nocookie.com/embed/oZl03QiNxLE';
const STARTS = [0, 14, 18, 29];
// Any address of YouTube or Google's video infrastructure: none may be asked for before the buyer asks for the film.
const YOUTUBE = /(^|\.)(youtube|youtube-nocookie|youtu|ytimg|googlevideo|ggpht)\.(com|be)$/i;
const SECTION = '#supply-evidence';
const FRAME = `${SECTION} button[aria-label]`;

/** Answers whatever the player asks of YouTube with an empty page, recording the requests. */
async function stubYoutube(page) {
  const seen = [];
  await page.route(url => YOUTUBE.test(url.hostname), route => {
    seen.push({ url: route.request().url(), referer: route.request().headers().referer, resource: route.request().resourceType() });
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title>' });
  });
  return seen;
}

for (const p of PAGES) {
  const c = COPY[p.lang];

  test(`${p.path}: the server HTML has the facade, the owner's words and the watch link, and no player, script or address of YouTube`, async ({ request }) => {
    const res = await request.get(p.path, { maxRedirects: 0 });
    expect(res.status()).toBe(200);
    const html = await res.text();
    const section = html.slice(html.indexOf('id="supply-evidence"'), html.indexOf('id="quality"'));
    for (const text of [c.eyebrow, c.title, c.watch, c.youtube, c.meta, ...c.chapters]) expect(section, text).toContain(text.replaceAll('&', '&amp;'));
    expect(section).toContain(`href="${WATCH}"`);
    expect(section).toContain('cassava-supply-evidence-poster');
    // Nothing of YouTube in the document that a browser would fetch or connect to.
    // (The site's footer has its own, lazy map iframe on the EN and VI pages: not the film's.)
    expect(section).not.toMatch(/<iframe\b/i);
    expect(html).not.toMatch(/<(iframe|link|script|img|source|video)\b[^>]*(youtube|ytimg|googlevideo|youtu\.be)/i);
    expect(html).not.toMatch(/rel="(preconnect|dns-prefetch|prefetch|preload)"[^>]*(youtube|ytimg|googlevideo)/i);
    expect(head(html).canonical).toBeTruthy();
  });

  test(`${p.path}: the page loads, scrolls to the end and settles without one request to YouTube`, async ({ page }) => {
    const requested = [];
    page.on('request', request => requested.push(new URL(request.url()).hostname));
    await page.goto(p.path, { waitUntil: 'networkidle' });
    await page.locator(SECTION).scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1500);
    expect(await page.locator(`${SECTION} iframe`).count()).toBe(0);
    expect(requested.filter(host => YOUTUBE.test(host))).toEqual([]);
    // The poster is this site's own file.
    await expect(page.locator(`${FRAME} img`)).toHaveAttribute('src', /cassava-supply-evidence-poster/);
  });

  test(`${p.path}: the poster starts one privacy-enhanced player in the same 16:9 frame, with the Referer, and nothing shifts`, async ({ page, baseURL }) => {
    const seen = await stubYoutube(page);
    await page.goto(p.path);
    const frame = page.locator(FRAME);
    await frame.scrollIntoViewIfNeeded();
    // Layout shifts from here on (not the page's own, from its loading) that move something in the evidence section.
    await page.evaluate(() => {
      window.__shift = 0;
      new PerformanceObserver(list => {
        for (const e of list.getEntries()) if (!e.hadRecentInput && e.sources?.some(s => s.node?.closest?.('#supply-evidence'))) window.__shift += e.value;
      }).observe({ type: 'layout-shift' });
    });
    // The frame itself (poster, then player): a stable box, whatever stands in it.
    const video = page.locator(`${SECTION} .aspect-video`);
    const box = () => video.boundingBox();
    const before = await box();
    // 16:9, except that it is never under 200 px tall (YouTube's minimum for a player's viewport): then the picture is letterboxed.
    expect(before.height).toBeGreaterThanOrEqual(200);
    if (before.width >= 356) expect(Math.abs(before.width / before.height - 16 / 9)).toBeLessThan(0.01);
    await frame.click();
    const player = page.locator(`${SECTION} iframe`);
    await expect(player).toHaveCount(1);
    await expect(player).toHaveAttribute('src', `${EMBED}?start=0&autoplay=1&rel=0&playsinline=1&hl=${p.hl}`);
    await expect(player).toHaveAttribute('title', 'Dried Cassava Chips Supply | From Sun-Drying to Bulk Handling | HMV Global');
    await expect(player).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
    expect(await player.getAttribute('allow')).toMatch(/fullscreen/);
    expect(await player.evaluate(el => el.allowFullscreen)).toBe(true);
    await expect(frame).toHaveCount(0);
    // The only requests to YouTube are the embed's, from the privacy-enhanced domain, with this site as the referrer.
    await expect.poll(() => seen.length).toBeGreaterThan(0);
    expect(seen.every(request => new URL(request.url).hostname === 'www.youtube-nocookie.com')).toBe(true);
    const embed = seen.find(request => request.resource === 'document');
    expect(embed.url).toContain('/embed/oZl03QiNxLE');
    expect(embed.referer, 'the Referer the embed needs (error 153 otherwise)').toMatch(new RegExp(`^${baseURL.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}`));
    // The frame did not move or change shape, and the page did not shift.
    const after = await box();
    for (const key of ['x', 'y', 'width', 'height']) expect(Math.abs(after[key] - before[key]), key).toBeLessThanOrEqual(0.5);
    const playerBox = await player.boundingBox();
    expect(playerBox.height).toBeGreaterThanOrEqual(200);
    if (playerBox.width >= 356) expect(Math.abs(playerBox.width / playerBox.height - 16 / 9)).toBeLessThan(0.01);
    expect(await page.evaluate(() => window.__shift)).toBe(0);
  });

  // YouTube documents 200 x 200 px as the least an embedded player's viewport may be (developers.google.com/youtube/player_parameters).
  // The frame stays 16:9 where it can; on a narrower phone it is 200 px high and the picture, poster and player alike, is
  // letterboxed. Poster and player are the same box, inside the card, and nothing shifts when one replaces the other.
  test(`${p.path}: the player is never under 200 x 200 px, is the poster's own box, stays in the card and shifts nothing`, async ({ page }) => {
    await stubYoutube(page);
    for (const width of [320, 360, 375, 390, 412, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(p.path);
      const frame = page.locator(FRAME);
      await frame.scrollIntoViewIfNeeded();
      await page.evaluate(() => {
        window.__shift = 0;
        new PerformanceObserver(list => {
          for (const e of list.getEntries()) if (!e.hadRecentInput && e.sources?.some(s => s.node?.closest?.('#supply-evidence'))) window.__shift += e.value;
        }).observe({ type: 'layout-shift' });
      });
      const box = page.locator(`${SECTION} .aspect-video`);
      const before = await box.boundingBox();
      const posterFit = await frame.locator('img').evaluate(img => getComputedStyle(img).objectFit);
      await frame.click();
      const player = page.locator(`${SECTION} iframe`);
      await expect(player).toHaveCount(1);
      const iframe = await player.boundingBox();
      const where = `${width}px: frame ${Math.round(before.width)}x${Math.round(before.height)}, iframe ${Math.round(iframe.width)}x${Math.round(iframe.height)}`;
      expect(iframe.width, where).toBeGreaterThanOrEqual(200);
      expect(iframe.height, where).toBeGreaterThanOrEqual(200);
      for (const key of ['x', 'y', 'width', 'height']) expect(Math.abs(iframe[key] - before[key]), `${where} ${key}`).toBeLessThanOrEqual(0.5);
      // Never wider than the card nor than the viewport, and no sideways scroll.
      const fit = await box.evaluate(el => ({ frame: el.getBoundingClientRect().width, card: el.parentElement.getBoundingClientRect().width, page: document.documentElement.scrollWidth }));
      expect(fit.frame, where).toBeLessThanOrEqual(fit.card + 0.5);
      expect(fit.page, where).toBeLessThanOrEqual(width);
      // 16:9 where the width allows it (a 200 px floor starts under 356 px of width); the poster shows its whole picture.
      if (before.width >= 356) expect(Math.abs(before.width / before.height - 16 / 9), where).toBeLessThan(0.01);
      expect(posterFit).toBe('contain');
      expect(await page.evaluate(() => window.__shift), where).toBe(0);
    }
  });

  test(`${p.path}: each chapter reloads the one player at its second`, async ({ page }) => {
    await stubYoutube(page);
    await page.goto(p.path);
    const chapters = page.locator(`${SECTION} nav button`);
    await chapters.first().scrollIntoViewIfNeeded();
    await expect(chapters).toHaveCount(4);
    for (const [i, start] of STARTS.entries()) {
      await chapters.nth(i).click();
      await expect(page.locator(`${SECTION} iframe`)).toHaveCount(1);
      await expect(page.locator(`${SECTION} iframe`)).toHaveAttribute('src', `${EMBED}?start=${start}&autoplay=1&rel=0&playsinline=1&hl=${p.hl}`);
      await expect(chapters.nth(i)).toHaveAttribute('aria-current', 'true');
      await expect(page.locator(`${SECTION} nav button[aria-current="true"]`)).toHaveCount(1);
      await expect(chapters.nth(i)).toContainText(c.chapters[i]);
    }
  });

  test(`${p.path}: the keyboard starts the film and the chapters, and moves into the player`, async ({ page }) => {
    await stubYoutube(page);
    await page.goto(p.path);
    const frame = page.locator(FRAME);
    await frame.scrollIntoViewIfNeeded();
    await frame.focus();
    await expect(frame).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.locator(`${SECTION} iframe`)).toHaveCount(1);
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe('IFRAME');
    // A chapter by keyboard: Space, and the focus stays on the chapter.
    const second = page.locator(`${SECTION} nav button`).nth(1);
    await second.focus();
    await page.keyboard.press('Space');
    await expect(page.locator(`${SECTION} iframe`)).toHaveAttribute('src', /start=14&/);
    await expect(second).toBeFocused();
    // The link to YouTube is a real link in a new tab that keeps the Referer.
    const link = page.locator(`${SECTION} a[href="${WATCH}"]`);
    await expect(link).toHaveText(c.youtube);
    await expect(link).toHaveAttribute('target', '_blank');
    expect(await link.getAttribute('rel')).toBe('noopener');
  });

  test(`${p.path}: with YouTube unreachable the page stays whole: the poster, the photographs and their lightbox, the call to action`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route(url => YOUTUBE.test(url.hostname), route => route.abort());
    await page.goto(p.path);
    const frame = page.locator(FRAME);
    await frame.scrollIntoViewIfNeeded();
    await frame.click(); // the player cannot load: nothing else may break
    await expect(page.locator(`${SECTION} iframe`)).toHaveCount(1);
    await expect(page.locator(`${SECTION} a[href="${WATCH}"]`)).toBeVisible();
    // The photographs still open larger and close again.
    const photo = page.locator(`${SECTION} .supply-evidence-frame`).first();
    await photo.scrollIntoViewIfNeeded();
    await photo.click();
    await expect(page.locator('dialog.supply-evidence-preview')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('dialog.supply-evidence-preview')).toHaveCount(0);
    // The page's commercial calls to action are untouched and enabled.
    await expect(page.locator('#rfq').locator('button, a').first()).toBeEnabled();
    expect(errors).toEqual([]);
  });

  test(`${p.path}: nothing scrolls sideways from 320 px to 1440 px, the film and its controls fit, and every control is a 44 px target`, async ({ page }) => {
    for (const width of [320, 390, 768, 1024, 1079, 1080, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(p.path);
      const section = page.locator(SECTION);
      await section.scrollIntoViewIfNeeded();
      const fit = await page.evaluate(selector => {
        const section = document.querySelector(selector);
        const card = section.querySelector('button[aria-label]').parentElement.parentElement;
        const box = card.getBoundingClientRect();
        const controls = [...section.querySelectorAll('button, a')].filter(el => !el.closest('.supply-evidence-frame') && !el.closest('dialog'));
        return {
          page: document.documentElement.scrollWidth, left: box.left, right: box.right,
          small: controls.filter(el => el.getBoundingClientRect().height < 44).map(el => el.textContent.trim().slice(0, 30)),
          clipped: [...card.querySelectorAll('*')].filter(el => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline' && el.tagName !== 'IMG').map(el => el.tagName),
        };
      }, SECTION);
      expect(fit.page, `${width}px`).toBeLessThanOrEqual(width);
      expect(fit.left, `${width}px`).toBeGreaterThanOrEqual(0);
      expect(fit.right, `${width}px`).toBeLessThanOrEqual(width);
      expect(fit.small, `${width}px: controls under 44 px`).toEqual([]);
      expect(fit.clipped, `${width}px`).toEqual([]);
    }
  });
}

test('the Chinese page says the film depends on the network and that nothing else does; no other page adds that note', async ({ request }) => {
  const note = '视频通过 YouTube 播放，能否观看取决于您所在的网络环境。无法播放时，产品规格、实景照片和询价渠道均不受影响。';
  for (const p of PAGES) {
    const html = await (await request.get(p.path)).text();
    expect(html.includes(note), p.path).toBe(p.lang === 'zh');
  }
});

test('the cassava pages keep their section ids and navigation, and the Trade Desk and RFQ calls to action', async ({ request }) => {
  for (const p of PAGES) {
    const html = await (await request.get(p.path)).text();
    expect(html, p.path).toContain('id="supply-evidence"');
    expect(html, p.path).toContain('href="#supply-evidence"');
    expect(html.indexOf('id="why-hmv"'), p.path).toBeLessThan(html.indexOf('id="supply-evidence"'));
    expect(html.indexOf('id="supply-evidence"'), p.path).toBeLessThan(html.indexOf('id="quality"'));
    expect(html, p.path).toContain('id="rfq"');
  }
});
